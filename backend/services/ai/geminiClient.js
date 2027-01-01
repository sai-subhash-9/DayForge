import axios from 'axios';
import crypto from 'crypto';
import { AVAILABLE_GEMINI_MODELS, env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import AIUsage from '../../models/AIUsage.js';

const responseCache = new Map();
const VALID_MODEL_IDS = new Set(AVAILABLE_GEMINI_MODELS.map((m) => m.id));

const getCacheKey = (userId, feature, model, inputStr) =>
  crypto.createHash('sha256').update(`${userId}:${feature}:${model}:${inputStr}`).digest('hex');

export const normalizeGeminiModel = (model) => {
  if (!model || typeof model !== 'string') return env.defaultAiModel;
  const trimmed = model.trim();
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('grok') || lower.startsWith('gemini-1.5') || lower.startsWith('gemini-2.0')) {
    return env.defaultAiModel;
  }
  if (lower === 'gemini-2.5-pro') return 'gemini-3.8-flash';
  if (lower.startsWith('gemini-2.5')) return 'gemini-3.5-flash-lite';
  if (VALID_MODEL_IDS.has(trimmed)) return trimmed;
  if (lower.startsWith('gemini')) return trimmed;
  return env.defaultAiModel;
};

export const mapGeminiError = (err) => {
  if (err instanceof AppError) return err;

  if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
    return new AppError('Google AI Studio timed out. Please try again in a moment.', 504, 'AI_TIMEOUT');
  }
  if (!err.response) {
    return new AppError(
      'Unable to reach Google AI Studio. Check your network connection and try again.',
      502,
      'AI_NETWORK_ERROR'
    );
  }

  const status = err.response.status;
  const apiMsg = err.response.data?.error?.message || err.response.data?.error || '';
  const lower = String(apiMsg).toLowerCase();

  if (status === 401 || status === 403 || lower.includes('api key not valid') || lower.includes('api_key_invalid')) {
    return new AppError(
      'Your Google AI Studio API key was rejected. Please verify or replace it in Settings.',
      401,
      'AI_INVALID_KEY'
    );
  }
  if (status === 429 || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return new AppError(
      'Google AI Studio rate limit or free quota reached. Please wait briefly and retry.',
      429,
      'AI_UPSTREAM_RATE_LIMIT'
    );
  }
  if (status === 400 || status === 404) {
    if (lower.includes('model')) {
      return new AppError(
        `The selected Gemini model is unavailable (${apiMsg}). Try switching models in Settings.`,
        400,
        'AI_UNSUPPORTED_MODEL'
      );
    }
    return new AppError(apiMsg || 'Invalid request to Google AI Studio.', 400, 'AI_BAD_REQUEST');
  }
  return new AppError('Google AI Studio returned an unexpected error. Please try again.', 502, 'AI_UPSTREAM_ERROR');
};

const extractGeminiText = (data) => {
  const parts = data?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    const text = parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('\n').trim();
    if (text) return text;
  }
  return '';
};

const toGeminiContents = (input) => {
  if (!Array.isArray(input)) {
    return { systemText: '', contents: [{ role: 'user', parts: [{ text: String(input || '') }] }] };
  }
  const systemChunks = [];
  const contents = [];
  for (const msg of input) {
    if (!msg?.content) continue;
    if (msg.role === 'system') {
      systemChunks.push(String(msg.content));
    } else {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(msg.content) }],
      });
    }
  }
  return {
    systemText: systemChunks.join('\n\n'),
    contents: contents.length ? contents : [{ role: 'user', parts: [{ text: '' }] }],
  };
};

/**
 * Validates a user-supplied Google AI Studio API key against /v1beta/models.
 * Never logs the API key.
 */
export const validateGeminiApiKey = async (apiKey) => {
  try {
    await axios.get(`${env.geminiApiBaseUrl}/models`, {
      params: { key: apiKey, pageSize: 5 },
      timeout: 15000,
    });
    return { valid: true };
  } catch (err) {
    throw mapGeminiError(err);
  }
};

/**
 * Calls Google AI Studio generateContent using the user's decrypted API key.
 */
export const callGeminiAPI = async ({
  userId,
  apiKey,
  feature,
  model = env.defaultAiModel,
  instructions = '',
  input,
  jsonMode = false,
  maxOutputTokens = env.aiMaxOutputTokens,
  temperature = 0.4,
  useCache = false,
}) => {
  const activeModel = normalizeGeminiModel(model);
  const cacheKey = useCache
    ? getCacheKey(userId, feature, activeModel, JSON.stringify({ instructions, input, jsonMode }))
    : null;

  if (cacheKey && responseCache.has(cacheKey)) {
    const entry = responseCache.get(cacheKey);
    if (Date.now() - entry.ts < env.aiCacheTtlMs) {
      await AIUsage.create({
        user: userId,
        feature,
        model: activeModel,
        cached: true,
        status: 'success',
      }).catch(() => {});
      return { ...entry.value, cached: true };
    }
    responseCache.delete(cacheKey);
  }

  const startedAt = Date.now();
  const { systemText, contents } = toGeminiContents(input);
  const fullSystem = [instructions, systemText].filter(Boolean).join('\n\n');

  const payload = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };
  if (fullSystem) {
    payload.systemInstruction = { parts: [{ text: fullSystem }] };
  }

  try {
    const url = `${env.geminiApiBaseUrl}/models/${encodeURIComponent(activeModel)}:generateContent`;
    const response = await axios.post(url, payload, {
      params: { key: apiKey },
      timeout: env.aiRequestTimeoutMs,
      headers: { 'Content-Type': 'application/json' },
    });

    const text = extractGeminiText(response.data);
    if (!text) {
      throw new AppError('Google AI Studio returned an empty response.', 502, 'AI_MALFORMED_RESPONSE');
    }

    const usageMeta = response.data?.usageMetadata || {};
    const inputTokens = usageMeta.promptTokenCount || 0;
    const outputTokens = usageMeta.candidatesTokenCount || 0;
    const totalTokens = usageMeta.totalTokenCount || inputTokens + outputTokens;

    await AIUsage.create({
      user: userId,
      feature,
      model: activeModel,
      inputTokens,
      outputTokens,
      totalTokens,
      latencyMs: Date.now() - startedAt,
      cached: false,
      status: 'success',
    }).catch(() => {});

    const result = {
      text,
      usage: { inputTokens, outputTokens, totalTokens },
      model: activeModel,
      cached: false,
    };
    if (cacheKey) {
      responseCache.set(cacheKey, { ts: Date.now(), value: result });
    }
    return result;
  } catch (err) {
    const mapped = mapGeminiError(err);
    await AIUsage.create({
      user: userId,
      feature,
      model: activeModel,
      latencyMs: Date.now() - startedAt,
      status: 'error',
      errorCode: mapped.code,
    }).catch(() => {});
    throw mapped;
  }
};

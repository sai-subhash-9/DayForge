import axios from 'axios';
import crypto from 'crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import AIUsage from '../../models/AIUsage.js';

const responseCache = new Map();

const getCacheKey = (userId, feature, model, inputStr) =>
  crypto.createHash('sha256').update(`${userId}:${feature}:${model}:${inputStr}`).digest('hex');

export const mapXaiError = (err) => {
  if (err instanceof AppError) return err;

  if (err.code === 'ECONNABORTED' || err.message?.toLowerCase().includes('timeout')) {
    return new AppError(
      'The xAI Grok API timed out. Please try again in a moment.',
      504,
      'AI_TIMEOUT'
    );
  }
  if (!err.response) {
    return new AppError(
      'Unable to reach the xAI API. Check your network connection or try again shortly.',
      502,
      'AI_NETWORK_ERROR'
    );
  }

  const status = err.response.status;
  const apiMsg = err.response.data?.error?.message || err.response.data?.error || '';

  if (status === 401 || status === 403) {
    return new AppError(
      'Your Grok API key was rejected by xAI. Please verify or rotate your key in Settings.',
      401,
      'AI_INVALID_KEY'
    );
  }
  if (status === 402 || String(apiMsg).toLowerCase().includes('credit') || String(apiMsg).toLowerCase().includes('quota')) {
    return new AppError(
      'Your xAI account appears to have insufficient API credits. Please check your xAI billing console.',
      402,
      'AI_INSUFFICIENT_CREDITS'
    );
  }
  if (status === 429) {
    return new AppError(
      'xAI rate limit reached. Please wait briefly before retrying.',
      429,
      'AI_UPSTREAM_RATE_LIMIT'
    );
  }
  if (status === 400 || status === 404) {
    if (String(apiMsg).toLowerCase().includes('model')) {
      return new AppError(
        `The selected Grok model is unavailable or unsupported (${apiMsg}). Try switching models in Settings.`,
        400,
        'AI_UNSUPPORTED_MODEL'
      );
    }
    return new AppError(apiMsg || 'Invalid AI request payload.', 400, 'AI_BAD_REQUEST');
  }
  return new AppError('xAI service returned an unexpected error. Please try again.', 502, 'AI_UPSTREAM_ERROR');
};

/**
 * Extracts text content cleanly from an xAI /v1/responses payload.
 */
export const extractResponseText = (data) => {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.output)) {
    const chunks = [];
    for (const item of data.output) {
      if (item.type === 'message' && Array.isArray(item.content)) {
        for (const part of item.content) {
          if ((part.type === 'output_text' || part.type === 'text') && typeof part.text === 'string') {
            chunks.push(part.text);
          }
        }
      }
    }
    if (chunks.length) return chunks.join('\n').trim();
  }
  return '';
};

/**
 * Validates a user-supplied xAI API key against /v1/api-key (with /v1/language-models fallback).
 * Never logs the API key.
 */
export const validateXaiApiKey = async (apiKey) => {
  const client = axios.create({
    baseURL: env.xaiApiBaseUrl,
    timeout: 15000,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
  });

  try {
    const res = await client.get('/api-key');
    return { valid: true, metadata: { name: res.data?.name || 'xAI Key', blocked: Boolean(res.data?.api_key_blocked) } };
  } catch (err) {
    if (err.response?.status === 404) {
      try {
        await client.get('/language-models');
        return { valid: true, metadata: { name: 'xAI Key', blocked: false } };
      } catch (fallbackErr) {
        throw mapXaiError(fallbackErr);
      }
    }
    throw mapXaiError(err);
  }
};

/**
 * Calls POST https://api.x.ai/v1/responses on the backend using the decrypted per-user key.
 */
export const callGrokResponsesAPI = async ({
  userId,
  apiKey,
  feature,
  model = env.defaultAiModel,
  instructions,
  input,
  jsonSchema = null,
  maxOutputTokens = env.aiMaxOutputTokens,
  temperature = 0.4,
  useCache = false,
}) => {
  const cacheKey = useCache ? getCacheKey(userId, feature, model, JSON.stringify({ instructions, input })) : null;
  if (cacheKey && responseCache.has(cacheKey)) {
    const entry = responseCache.get(cacheKey);
    if (Date.now() - entry.ts < env.aiCacheTtlMs) {
      await AIUsage.create({
        user: userId,
        feature,
        model,
        cached: true,
        status: 'success',
      }).catch(() => {});
      return { ...entry.value, cached: true };
    }
    responseCache.delete(cacheKey);
  }

  const startedAt = Date.now();
  const payload = {
    model,
    input: Array.isArray(input)
      ? input
      : [
          ...(instructions ? [{ role: 'system', content: instructions }] : []),
          { role: 'user', content: String(input) },
        ],
    max_output_tokens: maxOutputTokens,
    temperature,
    store: false,
  };

  if (jsonSchema) {
    payload.text = {
      format: {
        type: 'json_schema',
        name: jsonSchema.name,
        schema: jsonSchema.schema,
        strict: true,
      },
    };
  }

  try {
    const response = await axios.post(`${env.xaiApiBaseUrl}/responses`, payload, {
      timeout: env.aiRequestTimeoutMs,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    const text = extractResponseText(response.data);
    if (!text) {
      throw new AppError('Grok returned an empty or malformed response.', 502, 'AI_MALFORMED_RESPONSE');
    }

    const usage = response.data?.usage || {};
    const inputTokens = usage.input_tokens || usage.prompt_tokens || 0;
    const outputTokens = usage.output_tokens || usage.completion_tokens || 0;
    const totalTokens = usage.total_tokens || inputTokens + outputTokens;

    await AIUsage.create({
      user: userId,
      feature,
      model,
      inputTokens,
      outputTokens,
      totalTokens,
      latencyMs: Date.now() - startedAt,
      cached: false,
      status: 'success',
    }).catch(() => {});

    const result = { text, usage: { inputTokens, outputTokens, totalTokens }, model, cached: false };
    if (cacheKey) {
      responseCache.set(cacheKey, { ts: Date.now(), value: result });
    }
    return result;
  } catch (err) {
    const mapped = mapXaiError(err);
    await AIUsage.create({
      user: userId,
      feature,
      model,
      latencyMs: Date.now() - startedAt,
      status: 'error',
      errorCode: mapped.code,
    }).catch(() => {});
    throw mapped;
  }
};

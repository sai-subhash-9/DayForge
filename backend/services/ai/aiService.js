import AICredential from '../../models/AICredential.js';
import AIUsage from '../../models/AIUsage.js';
import { AVAILABLE_GEMINI_MODELS, env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { encryptSecret, decryptSecret, maskApiKey } from '../../utils/encryption.js';
import { callGeminiAPI, normalizeGeminiModel, validateGeminiApiKey } from './geminiClient.js';
import { buildProductivityContext } from './aiContextBuilder.js';
import { formatDateKey, addDaysToDateKey } from '../../utils/dateUtils.js';
import {
  aiDailyInsightOutputSchema,
  aiWeeklyReviewOutputSchema,
  aiMonthlyReviewOutputSchema,
  aiTomorrowPlanOutputSchema,
  aiTaskPreviewOutputSchema,
} from '../../validators/ai.validator.js';

const SYSTEM_BASE = `You are DayForge AI Coach, an insightful, grounded personal productivity coach.
Rules:
1. Base every claim strictly on the user's actual database records provided in JSON context.
2. NEVER invent statistics, completion counts, or streaks that are not in the context.
3. Distinguish between insufficient tracking data and poor performance.
4. Keep advice realistic, concise, calm, and actionable—never preachy or generic.`;

const parseAndValidateJson = (rawText, zodSchema) => {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new AppError('Gemini returned malformed JSON. Please retry.', 502, 'AI_MALFORMED_JSON');
  }
  const checked = zodSchema.safeParse(parsed);
  if (!checked.success) {
    throw new AppError('Gemini response failed schema validation. Please retry.', 502, 'AI_SCHEMA_MISMATCH');
  }
  return checked.data;
};

export const getActiveDecryptedKey = async (user) => {
  if (user.aiSettings?.enabled === false) {
    throw new AppError('AI features are disabled in your Settings. Enable AI to use this feature.', 403, 'AI_DISABLED');
  }
  const cred = await AICredential.findOne({ user: user._id }).select('+encryptedKey +iv +authTag');
  if (!cred) {
    throw new AppError(
      'No Google AI Studio API key configured. Add your Gemini API key in Settings -> AI Integration.',
      400,
      'AI_KEY_MISSING'
    );
  }
  const apiKey = decryptSecret({
    encryptedKey: cred.encryptedKey,
    iv: cred.iv,
    authTag: cred.authTag,
  });
  return {
    apiKey,
    model: normalizeGeminiModel(user.aiSettings?.model || env.defaultAiModel),
  };
};

export const saveUserApiKey = async (user, { apiKey, validateNow = true }) => {
  let isValid = false;
  let lastValidatedAt = null;
  if (validateNow) {
    const check = await validateGeminiApiKey(apiKey);
    isValid = Boolean(check.valid);
    lastValidatedAt = new Date();
  }

  const encrypted = encryptSecret(apiKey);
  const { keyPrefix, keyLast4 } = maskApiKey(apiKey);

  const cred = await AICredential.findOneAndUpdate(
    { user: user._id },
    {
      user: user._id,
      provider: 'gemini',
      encryptedKey: encrypted.encryptedKey,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      keyPrefix,
      keyLast4,
      isValid,
      lastValidatedAt,
    },
    { upsert: true, new: true }
  );

  return cred.toMaskedJSON();
};

export const validateSavedApiKey = async (user) => {
  const cred = await AICredential.findOne({ user: user._id }).select('+encryptedKey +iv +authTag');
  if (!cred) {
    throw new AppError('No saved Google AI Studio API key found to validate.', 404, 'AI_KEY_MISSING');
  }
  const apiKey = decryptSecret({
    encryptedKey: cred.encryptedKey,
    iv: cred.iv,
    authTag: cred.authTag,
  });

  try {
    await validateGeminiApiKey(apiKey);
    cred.provider = 'gemini';
    cred.isValid = true;
    cred.lastValidatedAt = new Date();
    await cred.save();
    return cred.toMaskedJSON();
  } catch (err) {
    cred.isValid = false;
    cred.lastValidatedAt = new Date();
    await cred.save();
    throw err;
  }
};

export const deleteSavedApiKey = async (user) => {
  await AICredential.deleteOne({ user: user._id });
  return { hasKey: false };
};

export const getAIStatusAndUsage = async (user) => {
  const [cred, usageAgg, recentUsage] = await Promise.all([
    AICredential.findOne({ user: user._id }),
    AIUsage.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          successfulRequests: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
          cachedRequests: { $sum: { $cond: ['$cached', 1, 0] } },
          totalTokens: { $sum: '$totalTokens' },
          inputTokens: { $sum: '$inputTokens' },
          outputTokens: { $sum: '$outputTokens' },
        },
      },
    ]),
    AIUsage.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('feature model totalTokens cached status createdAt'),
  ]);

  const normalizedModel = normalizeGeminiModel(user.aiSettings?.model || env.defaultAiModel);

  return {
    credential: cred ? cred.toMaskedJSON() : { hasKey: false, isValid: false },
    settings: { ...user.aiSettings?.toObject?.(), ...user.aiSettings, model: normalizedModel },
    availableModels: AVAILABLE_GEMINI_MODELS,
    defaultModel: env.defaultAiModel,
    usage: usageAgg[0] || {
      totalRequests: 0,
      successfulRequests: 0,
      cachedRequests: 0,
      totalTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
    },
    recentUsage,
  };
};

export const runAICoachChat = async (user, { message, history = [], includeJournals = false }) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const context = await buildProductivityContext(user, { scope: 'monthly', includeJournals });

  const input = [
    {
      role: 'system',
      content: `${SYSTEM_BASE}\n\nUser Productivity Context (JSON):\n${JSON.stringify(context)}`,
    },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: message },
  ];

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'chat',
    model,
    input,
  });

  return {
    reply: result.text,
    model: result.model,
    usage: result.usage,
    privacyNotice: context.privacyNotice,
  };
};

export const generateDailyInsight = async (user) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const context = await buildProductivityContext(user, { scope: 'weekly' });

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'daily_insight',
    model,
    useCache: true,
    jsonMode: true,
    instructions: `${SYSTEM_BASE}\nReturn STRICT JSON only with keys: "headline", "insight", "focusRecommendation", "categorySpotlight".`,
    input: `Analyze this user's actual weekly productivity data and return ONE personalized daily insight card:\n${JSON.stringify(context)}`,
  });

  const data = parseAndValidateJson(result.text, aiDailyInsightOutputSchema);
  return { ...data, model: result.model, cached: result.cached, generatedAt: new Date().toISOString() };
};

export const generateAIWeeklyReview = async (user) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const context = await buildProductivityContext(user, { scope: 'weekly', includeJournals: true });

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'weekly_review',
    model,
    jsonMode: true,
    instructions: `${SYSTEM_BASE}\nReturn STRICT JSON only with keys: "weeklySummary" (string), "biggestAchievements" (string[]), "weakestAreas" (string[]), "repeatedProblems" (string[]), "positivePatterns" (string[]), "recommendedAdjustments" (string[]), "suggestedNextWeekPriorities" (string[]).`,
    input: `Generate a structured weekly productivity review from these real records:\n${JSON.stringify(context)}`,
  });

  return {
    review: parseAndValidateJson(result.text, aiWeeklyReviewOutputSchema),
    model: result.model,
    usage: result.usage,
  };
};

export const generateAIMonthlyReview = async (user) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const context = await buildProductivityContext(user, { scope: 'monthly', includeJournals: true });

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'monthly_review',
    model,
    jsonMode: true,
    instructions: `${SYSTEM_BASE}\nReturn STRICT JSON only with keys: "personalProgress" (string), "consistencyPatterns" (string[]), "strongestCategories" (string[]), "neglectedCategories" (string[]), "goalDevelopment" (string), "recurringObstacles" (string[]), "practicalRecommendations" (string[]), "monthOverMonthComparison" (string).`,
    input: `Generate a structured monthly productivity report comparing with the previous month using these real records:\n${JSON.stringify(context)}`,
  });

  return {
    review: parseAndValidateJson(result.text, aiMonthlyReviewOutputSchema),
    model: result.model,
    usage: result.usage,
  };
};

export const generateAITomorrowPlan = async (user, options = {}) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const context = await buildProductivityContext(user, { scope: 'weekly' });
  const todayKey = formatDateKey(new Date(), user.timezone);
  const targetDateKey = options.targetDateKey || addDaysToDateKey(todayKey, 1);

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'tomorrow_plan',
    model,
    jsonMode: true,
    instructions: `${SYSTEM_BASE}\nNever exceed the user's dailyAvailableHours (${user.dailyAvailableHours}h = ${user.dailyAvailableHours * 60} mins). Return STRICT JSON only with keys: "dailyIntention" (string), "estimatedTotalMinutes" (number), "rationale" (string), "topThreePriorities" (string[], max 3), "proposedTasks" (array of {title, category, priority: "critical"|"high"|"medium"|"low", estimatedDuration (number), scheduledTime (HH:mm or ""), reason}), "recommendedHabits" (string[]).`,
    input: `Suggest a realistic plan for ${targetDateKey}. User preferences: ${JSON.stringify(options)}.\nProductivity context:\n${JSON.stringify(context)}`,
  });

  return {
    targetDateKey,
    plan: parseAndValidateJson(result.text, aiTomorrowPlanOutputSchema),
    requiresApproval: true,
    model: result.model,
  };
};

export const generateTaskPreviewFromText = async (user, prompt) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const todayKey = formatDateKey(new Date(), user.timezone);
  const tomorrowKey = addDaysToDateKey(todayKey, 1);

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'task_preview',
    model,
    jsonMode: true,
    instructions: `Extract a structured task from natural language. Today is ${todayKey}, tomorrow is ${tomorrowKey}, timezone is ${user.timezone}. Available categories: ${user.categories.join(', ')}. Return STRICT JSON only with keys: "title" (string), "description" (string), "scheduledDate" (YYYY-MM-DD or ""), "scheduledTime" (HH:mm 24h or ""), "estimatedDuration" (number), "category" (string), "priority" ("critical"|"high"|"medium"|"low"), "confidenceNote" (string).`,
    input: prompt,
  });

  return {
    preview: parseAndValidateJson(result.text, aiTaskPreviewOutputSchema),
    requiresConfirmation: true,
    model: result.model,
  };
};

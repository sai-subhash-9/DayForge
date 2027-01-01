import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import {
  deleteSavedApiKey,
  generateAIMonthlyReview,
  generateAITomorrowPlan,
  generateAIWeeklyReview,
  generateDailyInsight,
  generateTaskPreviewFromText,
  getAIStatusAndUsage,
  runAICoachChat,
  saveUserApiKey,
  validateSavedApiKey,
} from '../services/ai/aiService.js';

export const saveCredentials = asyncHandler(async (req, res) => {
  const result = await saveUserApiKey(req.user, req.body);
  return sendSuccess(res, { credential: result }, 'Google AI Studio API key saved securely');
});

export const validateCredentials = asyncHandler(async (req, res) => {
  const result = await validateSavedApiKey(req.user);
  return sendSuccess(res, { credential: result }, 'Google AI Studio API key is valid');
});

export const deleteCredentials = asyncHandler(async (req, res) => {
  const result = await deleteSavedApiKey(req.user);
  return sendSuccess(res, { credential: result }, 'Saved Google AI Studio API key removed');
});

export const getStatus = asyncHandler(async (req, res) => {
  const status = await getAIStatusAndUsage(req.user);
  return sendSuccess(res, status);
});

export const chat = asyncHandler(async (req, res) => {
  const data = await runAICoachChat(req.user, req.body);
  return sendSuccess(res, data);
});

export const dailyInsight = asyncHandler(async (req, res) => {
  const data = await generateDailyInsight(req.user);
  return sendSuccess(res, data);
});

export const weeklyReview = asyncHandler(async (req, res) => {
  const data = await generateAIWeeklyReview(req.user);
  return sendSuccess(res, data);
});

export const monthlyReview = asyncHandler(async (req, res) => {
  const data = await generateAIMonthlyReview(req.user);
  return sendSuccess(res, data);
});

export const tomorrowPlan = asyncHandler(async (req, res) => {
  const data = await generateAITomorrowPlan(req.user, req.body);
  return sendSuccess(res, data);
});

export const createTaskPreview = asyncHandler(async (req, res) => {
  const data = await generateTaskPreviewFromText(req.user, req.body.prompt);
  return sendSuccess(res, data);
});

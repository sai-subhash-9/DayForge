import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import {
  getActivityHeatmap,
  getCalendarRange,
  getDashboardOverview,
  getMonthlyReport,
  getWeeklyReport,
} from '../services/analytics/analyticsService.js';
import { formatDateKey, getMonthRange } from '../utils/dateUtils.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await getDashboardOverview(req.user);
  return sendSuccess(res, data);
});

export const getWeekly = asyncHandler(async (req, res) => {
  const data = await getWeeklyReport(req.user, req.query.date);
  return sendSuccess(res, data);
});

export const getMonthly = asyncHandler(async (req, res) => {
  const data = await getMonthlyReport(req.user, req.query.date);
  return sendSuccess(res, data);
});

export const getCategories = asyncHandler(async (req, res) => {
  const report = await getMonthlyReport(req.user, req.query.date);
  return sendSuccess(res, {
    monthKey: report.monthKey,
    categories: report.current.categories,
    consistency: report.current.consistency,
  });
});

export const getHeatmap = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(30, Number(req.query.days) || 180));
  const data = await getActivityHeatmap(req.user, days);
  return sendSuccess(res, { heatmap: data });
});

export const getCalendar = asyncHandler(async (req, res) => {
  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const month = getMonthRange(todayKey);
  const startKey = req.query.startDate || month.startKey;
  const endKey = req.query.endDate || month.endKey;
  const data = await getCalendarRange(req.user, startKey, endKey);
  return sendSuccess(res, { startKey, endKey, ...data });
});

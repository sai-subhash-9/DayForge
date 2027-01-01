import DailyReview from '../models/DailyReview.js';
import WeeklyReview from '../models/WeeklyReview.js';
import MonthlyReview from '../models/MonthlyReview.js';
import Task from '../models/Task.js';
import HabitLog from '../models/HabitLog.js';
import FocusSession from '../models/FocusSession.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { formatDateKey, getWeekRange, getMonthRange } from '../utils/dateUtils.js';
import { getWeeklyReport, getMonthlyReport } from '../services/analytics/analyticsService.js';
import { awardXP, XP_REWARDS } from '../services/gamification/gamificationService.js';

export const getReviews = asyncHandler(async (req, res) => {
  const [daily, weekly, monthly] = await Promise.all([
    DailyReview.find({ user: req.user._id }).sort({ dateKey: -1 }).limit(30),
    WeeklyReview.find({ user: req.user._id }).sort({ weekStartKey: -1 }).limit(16),
    MonthlyReview.find({ user: req.user._id }).sort({ monthKey: -1 }).limit(12),
  ]);
  return sendSuccess(res, { daily, weekly, monthly });
});

export const saveDailyReview = asyncHandler(async (req, res) => {
  const dateKey = req.body.dateKey || formatDateKey(new Date(), req.user.timezone);
  const [tasks, habitLogs, focusSessions] = await Promise.all([
    Task.find({ user: req.user._id, scheduledDate: dateKey }),
    HabitLog.find({ user: req.user._id, dateKey, completed: true }),
    FocusSession.find({ user: req.user._id, dateKey, sessionType: 'work' }),
  ]);

  const snapshot = {
    tasksCompleted: tasks.filter((t) => t.status === 'completed').length,
    tasksUnfinished: tasks.filter((t) => t.status !== 'completed' && t.status !== 'skipped').length,
    habitsCompleted: habitLogs.length,
    focusMinutes: focusSessions.reduce((s, f) => s + (f.actualMinutes || 0), 0),
  };

  let review = await DailyReview.findOne({ user: req.user._id, dateKey });
  let xpResult = null;
  if (!review) {
    review = await DailyReview.create({
      user: req.user._id,
      dateKey,
      snapshot,
      ...req.body,
      xpAwarded: true,
    });
    xpResult = await awardXP(req.user._id, XP_REWARDS.DAILY_REVIEW);
  } else {
    Object.assign(review, req.body, { snapshot });
    await review.save();
  }

  return sendSuccess(res, { review, xpResult }, 'Daily review saved');
});

export const saveWeeklyReview = asyncHandler(async (req, res) => {
  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const range = req.body.weekStartKey
    ? getWeekRange(req.body.weekStartKey, req.user.weekStartsOn)
    : getWeekRange(todayKey, req.user.weekStartsOn);
  const report = await getWeeklyReport(req.user, range.startKey);

  let review = await WeeklyReview.findOne({ user: req.user._id, weekStartKey: range.startKey });
  let xpResult = null;
  if (!review) {
    review = await WeeklyReview.create({
      user: req.user._id,
      weekStartKey: range.startKey,
      weekEndKey: range.endKey,
      metricsSnapshot: report.current,
      ...req.body,
      xpAwarded: true,
    });
    xpResult = await awardXP(req.user._id, XP_REWARDS.WEEKLY_REVIEW);
  } else {
    Object.assign(review, req.body, { metricsSnapshot: report.current });
    await review.save();
  }

  return sendSuccess(res, { review, xpResult }, 'Weekly review saved');
});

export const saveMonthlyReview = asyncHandler(async (req, res) => {
  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const monthKey = req.body.monthKey || getMonthRange(todayKey).monthKey;
  const report = await getMonthlyReport(req.user, `${monthKey}-15`);

  let review = await MonthlyReview.findOne({ user: req.user._id, monthKey });
  let xpResult = null;
  if (!review) {
    review = await MonthlyReview.create({
      user: req.user._id,
      monthKey,
      metricsSnapshot: report.current,
      ...req.body,
      xpAwarded: true,
    });
    xpResult = await awardXP(req.user._id, XP_REWARDS.MONTHLY_REVIEW);
  } else {
    Object.assign(review, req.body, { metricsSnapshot: report.current });
    await review.save();
  }

  return sendSuccess(res, { review, xpResult }, 'Monthly review saved');
});

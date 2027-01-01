import Habit from '../models/Habit.js';
import HabitLog from '../models/HabitLog.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { formatDateKey, addDaysToDateKey } from '../utils/dateUtils.js';
import { getHabitHistoryAndStats, logHabitForDate } from '../services/habits/habitService.js';

export const getHabits = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const filter = { user: req.user._id };
  if (status && status !== 'all') filter.status = status;

  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const weekStartKey = addDaysToDateKey(todayKey, -6);

  const [habits, recentLogs] = await Promise.all([
    Habit.find(filter).sort({ status: 1, createdAt: 1 }),
    HabitLog.find({
      user: req.user._id,
      dateKey: { $gte: weekStartKey, $lte: todayKey },
      completed: true,
    }),
  ]);

  const logsByHabit = {};
  for (const l of recentLogs) {
    const id = String(l.habit);
    if (!logsByHabit[id]) logsByHabit[id] = [];
    logsByHabit[id].push(l.dateKey);
  }

  const enriched = habits.map((h) => {
    const dates = logsByHabit[String(h._id)] || [];
    return {
      ...h.toObject(),
      completedToday: dates.includes(todayKey),
      last7Days: dates,
    };
  });

  return sendSuccess(res, { habits: enriched, todayKey });
});

export const createHabit = asyncHandler(async (req, res) => {
  const data = {
    ...req.body,
    user: req.user._id,
    startDate: req.body.startDate || formatDateKey(new Date(), req.user.timezone),
  };
  if (data.goal === '') data.goal = null;
  const habit = await Habit.create(data);
  return sendCreated(res, { habit }, 'Habit created');
});

export const updateHabit = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new AppError('Habit not found', 404, 'HABIT_NOT_FOUND');

  Object.assign(habit, req.body);
  if (req.body.goal === '') habit.goal = null;
  await habit.save();
  return sendSuccess(res, { habit }, 'Habit updated');
});

export const deleteHabit = asyncHandler(async (req, res) => {
  const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new AppError('Habit not found', 404, 'HABIT_NOT_FOUND');
  await HabitLog.deleteMany({ user: req.user._id, habit: habit._id });
  return sendSuccess(res, null, 'Habit deleted');
});

export const logHabit = asyncHandler(async (req, res) => {
  const result = await logHabitForDate(req.user, req.params.id, req.body);
  return sendSuccess(res, result, 'Habit logged');
});

export const getHabitHistory = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, Number(req.query.days) || 90));
  const result = await getHabitHistoryAndStats(req.user, req.params.id, days);
  return sendSuccess(res, result);
});

import Habit from '../../models/Habit.js';
import HabitLog from '../../models/HabitLog.js';
import { AppError } from '../../utils/AppError.js';
import { calculateStreaks, formatDateKey, addDaysToDateKey } from '../../utils/dateUtils.js';
import {
  awardXP,
  evaluateAchievementsAndBests,
  XP_REWARDS,
} from '../gamification/gamificationService.js';

export const recalculateHabitMetrics = async (userId, habitId, timeZone = 'UTC') => {
  const habit = await Habit.findOne({ _id: habitId, user: userId });
  if (!habit) return null;

  const logs = await HabitLog.find({ user: userId, habit: habitId, completed: true }).select('dateKey');
  const dateKeys = logs.map((l) => l.dateKey);
  const todayKey = formatDateKey(new Date(), timeZone);
  const { currentStreak, longestStreak } = calculateStreaks(dateKeys, todayKey);

  habit.currentStreak = currentStreak;
  habit.longestStreak = Math.max(habit.longestStreak || 0, longestStreak);
  habit.totalCompletions = dateKeys.length;
  await habit.save();
  return habit;
};

export const logHabitForDate = async (user, habitId, payload) => {
  const habit = await Habit.findOne({ _id: habitId, user: user._id });
  if (!habit) throw new AppError('Habit not found', 404, 'HABIT_NOT_FOUND');

  const dateKey = payload.dateKey || formatDateKey(new Date(), user.timezone);
  let log = await HabitLog.findOne({ user: user._id, habit: habit._id, dateKey });

  let xpResult = null;
  if (!log) {
    log = await HabitLog.create({
      user: user._id,
      habit: habit._id,
      dateKey,
      completed: payload.completed ?? true,
      value: payload.value ?? habit.target,
      notes: payload.notes || '',
      xpAwarded: false,
    });
  } else {
    log.completed = payload.completed ?? !log.completed;
    if (typeof payload.value === 'number') log.value = payload.value;
    if (typeof payload.notes === 'string') log.notes = payload.notes;
  }

  if (log.completed && !log.xpAwarded) {
    log.xpAwarded = true;
    xpResult = await awardXP(user._id, XP_REWARDS.HABIT_COMPLETE);
  }
  await log.save();

  const updatedHabit = await recalculateHabitMetrics(user._id, habit._id, user.timezone);
  const unlockedAchievements = log.completed ? await evaluateAchievementsAndBests(user._id) : [];

  return { log, habit: updatedHabit, xpResult, unlockedAchievements };
};

export const getHabitHistoryAndStats = async (user, habitId, days = 90) => {
  const habit = await Habit.findOne({ _id: habitId, user: user._id });
  if (!habit) throw new AppError('Habit not found', 404, 'HABIT_NOT_FOUND');

  const todayKey = formatDateKey(new Date(), user.timezone);
  const startKey = addDaysToDateKey(todayKey, -(days - 1));
  const logs = await HabitLog.find({
    user: user._id,
    habit: habit._id,
    dateKey: { $gte: startKey, $lte: todayKey },
  }).sort({ dateKey: 1 });

  const completedInWindow = logs.filter((l) => l.completed).length;
  const completionRate = Math.round((completedInWindow / Math.max(1, days)) * 100);

  return {
    habit,
    windowDays: days,
    startKey,
    endKey: todayKey,
    completedInWindow,
    completionRate,
    logs,
  };
};

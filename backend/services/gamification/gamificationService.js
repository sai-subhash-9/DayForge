import User from '../../models/User.js';
import Task from '../../models/Task.js';
import Habit from '../../models/Habit.js';
import HabitLog from '../../models/HabitLog.js';
import FocusSession from '../../models/FocusSession.js';
import Project from '../../models/Project.js';
import Achievement from '../../models/Achievement.js';
import UserAchievement from '../../models/UserAchievement.js';
import Notification from '../../models/Notification.js';

export const XP_REWARDS = {
  TASK_NORMAL: 10,
  TASK_HIGH: 20,
  HABIT_COMPLETE: 10,
  DAILY_REVIEW: 15,
  WEEKLY_REVIEW: 50,
  MONTHLY_REVIEW: 100,
  PROJECT_MILESTONE: 100,
  FOCUS_SESSION: 15,
};

export const ACHIEVEMENT_CATALOG = [
  {
    code: 'FIRST_TASK',
    title: 'First Task',
    description: 'Completed your very first task in DAYFORGE.',
    icon: 'CheckCircle2',
    category: 'Execution',
    xpReward: 20,
  },
  {
    code: 'FIRST_WEEK',
    title: 'First Week',
    description: 'Logged activity across 7 distinct days.',
    icon: 'CalendarCheck',
    category: 'Consistency',
    xpReward: 50,
  },
  {
    code: 'CONSISTENCY_BUILDER',
    title: 'Consistency Builder',
    description: 'Reached a 7-day habit streak on any active habit.',
    icon: 'Flame',
    category: 'Habits',
    xpReward: 75,
  },
  {
    code: 'FOCUS_MASTER',
    title: 'Focus Master',
    description: 'Accumulated 5 hours (300 minutes) of completed focus sessions.',
    icon: 'Timer',
    category: 'Focus',
    xpReward: 75,
  },
  {
    code: 'PROJECT_FINISHER',
    title: 'Project Finisher',
    description: 'Completed a tracked project end-to-end.',
    icon: 'FolderCheck',
    category: 'Projects',
    xpReward: 100,
  },
  {
    code: 'HUNDRED_TASKS',
    title: '100 Tasks Completed',
    description: 'Reached 100 completed tasks across your workspace.',
    icon: 'Trophy',
    category: 'Execution',
    xpReward: 150,
  },
  {
    code: 'COMEBACK_ACHIEVEMENT',
    title: 'Comeback Achievement',
    description: 'Returned and completed a task after a 3+ day break.',
    icon: 'Sparkles',
    category: 'Resilience',
    xpReward: 40,
  },
];

/**
 * Pure deterministic level formula:
 * Level 1: 0-99 XP, Level 2: 100-249 XP, scaling gently by +50 per level.
 */
export const calculateLevelFromXP = (xp) => {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  let threshold = 100;
  let accumulated = 0;

  while (safeXp >= accumulated + threshold) {
    accumulated += threshold;
    level += 1;
    threshold = 100 + (level - 1) * 50;
  }

  const currentLevelXp = safeXp - accumulated;
  const nextLevelXp = threshold;
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100));

  return { level, xp: safeXp, currentLevelXp, nextLevelXp, progressPercent };
};

export const getTaskXpAmount = (priority) =>
  priority === 'high' || priority === 'critical' ? XP_REWARDS.TASK_HIGH : XP_REWARDS.TASK_NORMAL;

export const ensureAchievementCatalogSeeded = async () => {
  for (const item of ACHIEVEMENT_CATALOG) {
    await Achievement.updateOne({ code: item.code }, { $setOnInsert: item }, { upsert: true });
  }
};

export const awardXP = async (userId, amount) => {
  if (!amount || amount <= 0) return null;
  const user = await User.findById(userId);
  if (!user) return null;
  user.xp = (user.xp || 0) + amount;
  user.level = calculateLevelFromXP(user.xp).level;
  await user.save();
  return { xp: user.xp, level: user.level, awarded: amount };
};

const unlockAchievementIfNew = async (userId, code) => {
  const existing = await UserAchievement.findOne({ user: userId, code });
  if (existing) return null;

  await ensureAchievementCatalogSeeded();
  const ach = await Achievement.findOne({ code });
  if (!ach) return null;

  try {
    await UserAchievement.create({ user: userId, achievement: ach._id, code: ach.code });
    await awardXP(userId, ach.xpReward);
    await Notification.create({
      user: userId,
      type: 'achievement',
      title: `Achievement Unlocked: ${ach.title}`,
      message: `${ach.description} (+${ach.xpReward} XP)`,
      link: '/achievements',
    });
    return ach;
  } catch (err) {
    if (err.code === 11000) return null;
    throw err;
  }
};

export const evaluateAchievementsAndBests = async (userId) => {
  const unlocked = [];
  const [completedTasksCount, habits, focusAgg, completedProjectsCount, recentCompletedTasks] =
    await Promise.all([
      Task.countDocuments({ user: userId, status: 'completed' }),
      Habit.find({ user: userId }).select('longestStreak'),
      FocusSession.aggregate([
        { $match: { user: userId, sessionType: 'work' } },
        { $group: { _id: null, totalMinutes: { $sum: '$actualMinutes' } } },
      ]),
      Project.countDocuments({ user: userId, status: 'completed' }),
      Task.find({ user: userId, status: 'completed', completedAt: { $ne: null } })
        .sort({ completedAt: -1 })
        .limit(2)
        .select('completedAt'),
    ]);

  if (completedTasksCount >= 1) {
    const a = await unlockAchievementIfNew(userId, 'FIRST_TASK');
    if (a) unlocked.push(a);
  }
  if (completedTasksCount >= 100) {
    const a = await unlockAchievementIfNew(userId, 'HUNDRED_TASKS');
    if (a) unlocked.push(a);
  }
  const maxStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak || 0), 0);
  if (maxStreak >= 7) {
    const a = await unlockAchievementIfNew(userId, 'CONSISTENCY_BUILDER');
    if (a) unlocked.push(a);
  }
  const totalFocusMinutes = focusAgg[0]?.totalMinutes || 0;
  if (totalFocusMinutes >= 300) {
    const a = await unlockAchievementIfNew(userId, 'FOCUS_MASTER');
    if (a) unlocked.push(a);
  }
  if (completedProjectsCount >= 1) {
    const a = await unlockAchievementIfNew(userId, 'PROJECT_FINISHER');
    if (a) unlocked.push(a);
  }
  if (recentCompletedTasks.length === 2) {
    const gapMs =
      new Date(recentCompletedTasks[0].completedAt) - new Date(recentCompletedTasks[1].completedAt);
    if (gapMs >= 3 * 24 * 60 * 60 * 1000) {
      const a = await unlockAchievementIfNew(userId, 'COMEBACK_ACHIEVEMENT');
      if (a) unlocked.push(a);
    }
  }

  // Distinct active days for FIRST_WEEK
  const [taskDays, habitDays] = await Promise.all([
    Task.distinct('scheduledDate', { user: userId, status: 'completed', scheduledDate: { $ne: null } }),
    HabitLog.distinct('dateKey', { user: userId, completed: true }),
  ]);
  const distinctDays = new Set([...taskDays, ...habitDays]);
  if (distinctDays.size >= 7) {
    const a = await unlockAchievementIfNew(userId, 'FIRST_WEEK');
    if (a) unlocked.push(a);
  }

  // Update personal bests
  const dailyTaskAgg = await Task.aggregate([
    { $match: { user: userId, status: 'completed', scheduledDate: { $ne: null } } },
    { $group: { _id: '$scheduledDate', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 1 },
  ]);
  const mostTasksInOneDay = dailyTaskAgg[0]?.count || 0;

  await User.updateOne(
    { _id: userId },
    {
      $max: {
        'personalBests.mostTasksInOneDay': mostTasksInOneDay,
        'personalBests.longestHabitStreak': maxStreak,
      },
    }
  );

  return unlocked;
};

import Task from '../../models/Task.js';
import Habit from '../../models/Habit.js';
import Goal from '../../models/Goal.js';
import Project from '../../models/Project.js';
import Journal from '../../models/Journal.js';
import { formatDateKey, addDaysToDateKey } from '../../utils/dateUtils.js';
import { getWeeklyReport, getMonthlyReport } from '../analytics/analyticsService.js';

/**
 * Builds minimal, privacy-respecting user productivity context for Grok.
 * Never includes private journals or personal task notes unless explicitly opted in.
 */
export const buildProductivityContext = async (user, { scope = 'weekly', includeJournals = false } = {}) => {
  const todayKey = formatDateKey(new Date(), user.timezone);
  const startKey = addDaysToDateKey(todayKey, scope === 'monthly' ? -30 : -7);

  const [recentTasks, activeHabits, goals, projects, weekly, monthly] = await Promise.all([
    Task.find({
      user: user._id,
      scheduledDate: { $gte: startKey, $lte: addDaysToDateKey(todayKey, 3) },
    })
      .select('title category priority status scheduledDate estimatedDuration actualDuration deadline notes')
      .limit(60),
    Habit.find({ user: user._id, status: 'active' }).select('name category frequency currentStreak longestStreak totalCompletions'),
    Goal.find({ user: user._id, status: 'active' }).select('title type category targetDate progressPercentage'),
    Project.find({ user: user._id, status: { $in: ['planning', 'active'] } }).select('name deadline priority progressPercentage'),
    getWeeklyReport(user, todayKey),
    scope === 'monthly' ? getMonthlyReport(user, todayKey) : Promise.resolve(null),
  ]);

  const shareNotes = Boolean(user.aiSettings?.shareNotesWithAI);
  const shareJournals = Boolean(user.aiSettings?.shareJournalsWithAI && includeJournals);

  let journals = [];
  if (shareJournals) {
    journals = await Journal.find({
      user: user._id,
      dateKey: { $gte: startKey, $lte: todayKey },
    })
      .select('dateKey mood energyLevel productivityRating biggestAchievement biggestChallenge lessonsLearned')
      .limit(10);
  }

  return {
    todayKey,
    timezone: user.timezone,
    dailyAvailableHours: user.dailyAvailableHours,
    categories: user.categories,
    weeklyMetrics: {
      tasksPlanned: weekly.current.tasksPlanned,
      tasksCompleted: weekly.current.tasksCompleted,
      completionRate: weekly.current.completionRate,
      habitConsistency: weekly.current.habitConsistency,
      totalFocusHours: weekly.current.totalFocusHours,
      consistencyScore: weekly.current.consistency.score,
      categoryPerformance: weekly.current.categories.map((c) => ({
        category: c.category,
        planned: c.planned,
        completed: c.completed,
        habitLogs: c.habitLogs,
        status: c.label,
      })),
      deltasVsLastWeek: weekly.deltas,
    },
    ...(monthly
      ? {
          monthlyMetrics: {
            monthKey: monthly.monthKey,
            tasksPlanned: monthly.current.tasksPlanned,
            tasksCompleted: monthly.current.tasksCompleted,
            completionRate: monthly.current.completionRate,
            habitConsistency: monthly.current.habitConsistency,
            totalFocusHours: monthly.current.totalFocusHours,
            deltasVsLastMonth: monthly.deltas,
            categoryPerformance: monthly.current.categories.map((c) => ({
              category: c.category,
              planned: c.planned,
              completed: c.completed,
              status: c.label,
            })),
          },
        }
      : {}),
    recentTasks: recentTasks.map((t) => ({
      title: t.title,
      category: t.category,
      priority: t.priority,
      status: t.status,
      scheduledDate: t.scheduledDate,
      estimatedMinutes: t.estimatedDuration,
      deadline: t.deadline || undefined,
      ...(shareNotes && t.notes ? { notes: t.notes.slice(0, 200) } : {}),
    })),
    activeHabits,
    activeGoals: goals,
    activeProjects: projects,
    ...(shareJournals ? { recentJournals: journals } : {}),
    privacyNotice: {
      journalsIncluded: shareJournals,
      taskNotesIncluded: shareNotes,
    },
  };
};

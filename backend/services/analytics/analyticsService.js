import Task from '../../models/Task.js';
import Habit from '../../models/Habit.js';
import HabitLog from '../../models/HabitLog.js';
import Goal from '../../models/Goal.js';
import Project from '../../models/Project.js';
import FocusSession from '../../models/FocusSession.js';
import DailyReview from '../../models/DailyReview.js';
import WeeklyReview from '../../models/WeeklyReview.js';
import {
  formatDateKey,
  addDaysToDateKey,
  getWeekRange,
  getMonthRange,
  getPreviousMonthRange,
  getDateKeysInRange,
} from '../../utils/dateUtils.js';

/**
 * Pure deterministic Personal Consistency Score (0-100) with transparent methodology.
 * Weights:
 * - Task completion rate: 35%
 * - Habit adherence rate: 35%
 * - Active days coverage: 20%
 * - Review participation: 10%
 */
export const computeConsistencyScore = ({
  taskCompletionRate,
  habitAdherenceRate,
  activeDaysRatio,
  reviewParticipationRate,
}) => {
  const safe = (v) => Math.max(0, Math.min(100, Number(v) || 0));
  const score = Math.round(
    safe(taskCompletionRate) * 0.35 +
      safe(habitAdherenceRate) * 0.35 +
      safe(activeDaysRatio) * 0.2 +
      safe(reviewParticipationRate) * 0.1
  );

  return {
    score,
    methodology: {
      taskCompletionWeight: 35,
      habitAdherenceWeight: 35,
      dailyActivityWeight: 20,
      reviewParticipationWeight: 10,
      note: 'Measures recent system engagement across tasks, habits, active days, and reviews—not personal worth.',
    },
    components: {
      taskCompletionRate: Math.round(safe(taskCompletionRate)),
      habitAdherenceRate: Math.round(safe(habitAdherenceRate)),
      activeDaysRatio: Math.round(safe(activeDaysRatio)),
      reviewParticipationRate: Math.round(safe(reviewParticipationRate)),
    },
  };
};

/**
 * Classifies a category strictly distinguishing insufficient data from poor performance.
 */
export const classifyCategoryPerformance = ({ totalItems, completionRate }) => {
  if (totalItems < 2) {
    return {
      status: 'insufficient_data',
      label: 'Insufficient tracking',
      recommendation: 'Add a few tasks or habits in this category before evaluating performance.',
    };
  }
  if (completionRate >= 75) {
    return {
      status: 'strong',
      label: 'Strong activity',
      recommendation: 'Maintain your current cadence and protect these time blocks.',
    };
  }
  if (completionRate >= 45) {
    return {
      status: 'moderate',
      label: 'Moderate consistency',
      recommendation: 'Reduce friction by scheduling smaller, concrete next actions earlier in the day.',
    };
  }
  return {
    status: 'needs_attention',
    label: 'Needs attention',
    recommendation: 'Review recurring blockers, lower scope temporarily, and anchor one priority block.',
  };
};

const computePeriodStats = async (user, startKey, endKey) => {
  const days = getDateKeysInRange(startKey, endKey);
  const [tasks, activeHabits, habitLogs, focusSessions, dailyReviews] = await Promise.all([
    Task.find({ user: user._id, scheduledDate: { $gte: startKey, $lte: endKey } }),
    Habit.find({ user: user._id, status: 'active' }),
    HabitLog.find({ user: user._id, dateKey: { $gte: startKey, $lte: endKey }, completed: true }),
    FocusSession.find({ user: user._id, sessionType: 'work', dateKey: { $gte: startKey, $lte: endKey } }),
    DailyReview.find({ user: user._id, dateKey: { $gte: startKey, $lte: endKey } }),
  ]);

  const tasksPlanned = tasks.length;
  const tasksCompleted = tasks.filter((t) => t.status === 'completed').length;
  const tasksPending = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length;
  const tasksSkipped = tasks.filter((t) => t.status === 'skipped').length;
  const tasksRescheduled = tasks.filter((t) => t.status === 'rescheduled').length;
  const completionRate = tasksPlanned > 0 ? Math.round((tasksCompleted / tasksPlanned) * 100) : 0;

  const expectedHabitLogs = activeHabits.length * days.length;
  const habitCompletions = habitLogs.length;
  const habitConsistency =
    expectedHabitLogs > 0 ? Math.min(100, Math.round((habitCompletions / expectedHabitLogs) * 100)) : 0;

  const totalFocusMinutes = focusSessions.reduce((sum, s) => sum + (s.actualMinutes || 0), 0);
  const xpEarned =
    tasks
      .filter((t) => t.status === 'completed')
      .reduce((sum, t) => sum + (t.priority === 'high' || t.priority === 'critical' ? 20 : 10), 0) +
    habitCompletions * 10 +
    dailyReviews.length * 15 +
    focusSessions.length * 15;

  // Daily breakdown
  const dailyMap = {};
  for (const d of days) {
    dailyMap[d] = { dateKey: d, tasksPlanned: 0, tasksCompleted: 0, habitCompletions: 0, focusMinutes: 0, score: 0 };
  }
  for (const t of tasks) {
    if (dailyMap[t.scheduledDate]) {
      dailyMap[t.scheduledDate].tasksPlanned += 1;
      if (t.status === 'completed') dailyMap[t.scheduledDate].tasksCompleted += 1;
    }
  }
  for (const l of habitLogs) {
    if (dailyMap[l.dateKey]) dailyMap[l.dateKey].habitCompletions += 1;
  }
  for (const f of focusSessions) {
    if (dailyMap[f.dateKey]) dailyMap[f.dateKey].focusMinutes += f.actualMinutes || 0;
  }

  const dailySeries = Object.values(dailyMap).map((d) => ({
    ...d,
    score: d.tasksCompleted * 10 + d.habitCompletions * 8 + Math.round(d.focusMinutes / 10),
  }));

  const activeDaysCount = dailySeries.filter(
    (d) => d.tasksCompleted > 0 || d.habitCompletions > 0 || d.focusMinutes > 0
  ).length;

  const sortedByScore = [...dailySeries].sort((a, b) => b.score - a.score);
  const mostProductiveDay = sortedByScore[0]?.score > 0 ? sortedByScore[0] : null;
  const leastProductiveDay = sortedByScore[sortedByScore.length - 1] || null;

  // Category breakdown
  const categoryStats = {};
  for (const cat of user.categories || []) {
    categoryStats[cat] = { category: cat, planned: 0, completed: 0, habitLogs: 0 };
  }
  for (const t of tasks) {
    const cat = t.category || 'Other';
    if (!categoryStats[cat]) categoryStats[cat] = { category: cat, planned: 0, completed: 0, habitLogs: 0 };
    categoryStats[cat].planned += 1;
    if (t.status === 'completed') categoryStats[cat].completed += 1;
  }
  const habitById = new Map(activeHabits.map((h) => [String(h._id), h]));
  for (const l of habitLogs) {
    const h = habitById.get(String(l.habit));
    const cat = h?.category || 'Personal Development';
    if (!categoryStats[cat]) categoryStats[cat] = { category: cat, planned: 0, completed: 0, habitLogs: 0 };
    categoryStats[cat].habitLogs += 1;
  }

  const categories = Object.values(categoryStats).map((c) => {
    const totalItems = c.planned + c.habitLogs;
    const rate = c.planned > 0 ? Math.round((c.completed / c.planned) * 100) : c.habitLogs > 0 ? 100 : 0;
    const assessment = classifyCategoryPerformance({ totalItems, completionRate: rate });
    return {
      ...c,
      totalItems,
      completionRate: rate,
      ...assessment,
    };
  });

  const reviewParticipationRate = Math.min(100, Math.round((dailyReviews.length / Math.max(1, days.length)) * 100));
  const activeDaysRatio = Math.round((activeDaysCount / Math.max(1, days.length)) * 100);
  const consistency = computeConsistencyScore({
    taskCompletionRate: completionRate,
    habitAdherenceRate: habitConsistency,
    activeDaysRatio,
    reviewParticipationRate,
  });

  return {
    startKey,
    endKey,
    daysCount: days.length,
    tasksPlanned,
    tasksCompleted,
    tasksPending,
    tasksSkipped,
    tasksRescheduled,
    completionRate,
    habitCompletions,
    habitConsistency,
    totalFocusMinutes,
    totalFocusHours: Number((totalFocusMinutes / 60).toFixed(1)),
    xpEarned,
    reviewsCompleted: dailyReviews.length,
    activeDaysCount,
    mostProductiveDay,
    leastProductiveDay,
    dailySeries,
    categories,
    consistency,
  };
};

export const getWeeklyReport = async (user, referenceDateKey) => {
  const ref = referenceDateKey || formatDateKey(new Date(), user.timezone);
  const currentRange = getWeekRange(ref, user.weekStartsOn);
  const prevEnd = addDaysToDateKey(currentRange.startKey, -1);
  const prevRange = getWeekRange(prevEnd, user.weekStartsOn);

  const [current, previous, activeGoals] = await Promise.all([
    computePeriodStats(user, currentRange.startKey, currentRange.endKey),
    computePeriodStats(user, prevRange.startKey, prevRange.endKey),
    Goal.find({ user: user._id, status: { $in: ['active', 'completed'] } }).select('title progressPercentage status category'),
  ]);

  return {
    current,
    previous,
    deltas: {
      tasksCompleted: current.tasksCompleted - previous.tasksCompleted,
      completionRate: current.completionRate - previous.completionRate,
      habitConsistency: current.habitConsistency - previous.habitConsistency,
      focusMinutes: current.totalFocusMinutes - previous.totalFocusMinutes,
      xpEarned: current.xpEarned - previous.xpEarned,
    },
    goalsProgressed: activeGoals,
  };
};

export const getMonthlyReport = async (user, referenceDateKey) => {
  const ref = referenceDateKey || formatDateKey(new Date(), user.timezone);
  const currentRange = getMonthRange(ref);
  const prevRange = getPreviousMonthRange(ref);

  const [current, previous, goals] = await Promise.all([
    computePeriodStats(user, currentRange.startKey, currentRange.endKey),
    computePeriodStats(user, prevRange.startKey, prevRange.endKey),
    Goal.find({ user: user._id }).select('title progressPercentage status category targetDate'),
  ]);

  return {
    monthKey: currentRange.monthKey,
    previousMonthKey: prevRange.monthKey,
    current,
    previous,
    deltas: {
      tasksCompleted: current.tasksCompleted - previous.tasksCompleted,
      completionRate: current.completionRate - previous.completionRate,
      habitConsistency: current.habitConsistency - previous.habitConsistency,
      focusMinutes: current.totalFocusMinutes - previous.totalFocusMinutes,
      xpEarned: current.xpEarned - previous.xpEarned,
    },
    goals,
  };
};

export const getDashboardOverview = async (user) => {
  const todayKey = formatDateKey(new Date(), user.timezone);
  const nextWeekKey = addDaysToDateKey(todayKey, 14);

  const [
    todayTasks,
    activeHabits,
    todayHabitLogs,
    weeklyReport,
    upcomingTasks,
    upcomingProjects,
    activeGoals,
  ] = await Promise.all([
    Task.find({ user: user._id, scheduledDate: todayKey }).sort({ isTopThree: -1, order: 1, createdAt: 1 }),
    Habit.find({ user: user._id, status: 'active' }).sort({ createdAt: 1 }),
    HabitLog.find({ user: user._id, dateKey: todayKey, completed: true }),
    getWeeklyReport(user, todayKey),
    Task.find({
      user: user._id,
      deadline: { $gte: todayKey, $lte: nextWeekKey },
      status: { $nin: ['completed', 'skipped'] },
    })
      .sort({ deadline: 1 })
      .limit(6),
    Project.find({
      user: user._id,
      deadline: { $gte: todayKey, $lte: addDaysToDateKey(todayKey, 30) },
      status: { $in: ['planning', 'active'] },
    })
      .sort({ deadline: 1 })
      .limit(5),
    Goal.find({ user: user._id, status: 'active' }).sort({ targetDate: 1 }).limit(5),
  ]);

  const completedHabitIds = new Set(todayHabitLogs.map((l) => String(l.habit)));
  const habitsToday = activeHabits.map((h) => ({
    ...h.toObject(),
    completedToday: completedHabitIds.has(String(h._id)),
  }));

  const totalScheduled = todayTasks.length;
  const completed = todayTasks.filter((t) => t.status === 'completed').length;
  const skipped = todayTasks.filter((t) => t.status === 'skipped').length;
  const pending = totalScheduled - completed - skipped;
  const completionPercentage = totalScheduled > 0 ? Math.round((completed / totalScheduled) * 100) : 0;

  const topThree = todayTasks.filter((t) => t.isTopThree).slice(0, 3);
  const topPriorities =
    topThree.length > 0
      ? topThree
      : todayTasks
          .filter((t) => t.status !== 'completed' && t.status !== 'skipped')
          .sort((a, b) => {
            const rank = { critical: 4, high: 3, medium: 2, low: 1 };
            return (rank[b.priority] || 0) - (rank[a.priority] || 0);
          })
          .slice(0, 3);

  const upcomingMilestones = [];
  for (const g of activeGoals) {
    for (const m of g.milestones || []) {
      if (!m.completed && m.targetDate && m.targetDate >= todayKey) {
        upcomingMilestones.push({
          goalId: g._id,
          goalTitle: g.title,
          milestoneTitle: m.title,
          targetDate: m.targetDate,
        });
      }
    }
  }
  upcomingMilestones.sort((a, b) => a.targetDate.localeCompare(b.targetDate));

  return {
    todayKey,
    dailyProgress: {
      totalScheduled,
      completed,
      pending,
      skipped,
      completionPercentage,
    },
    topPriorities,
    habitsToday,
    weeklySummary: {
      tasksCompleted: weeklyReport.current.tasksCompleted,
      completionRate: weeklyReport.current.completionRate,
      habitConsistency: weeklyReport.current.habitConsistency,
      focusedHours: weeklyReport.current.totalFocusHours,
      xpEarned: weeklyReport.current.xpEarned,
      deltas: weeklyReport.deltas,
    },
    lifeBalance: weeklyReport.current.categories,
    consistency: weeklyReport.current.consistency,
    upcomingDeadlines: {
      tasks: upcomingTasks,
      projects: upcomingProjects,
      milestones: upcomingMilestones.slice(0, 5),
    },
  };
};

export const getActivityHeatmap = async (user, days = 180) => {
  const todayKey = formatDateKey(new Date(), user.timezone);
  const startKey = addDaysToDateKey(todayKey, -(days - 1));
  const [tasks, habitLogs, focusSessions] = await Promise.all([
    Task.find({ user: user._id, status: 'completed', scheduledDate: { $gte: startKey, $lte: todayKey } }).select('scheduledDate'),
    HabitLog.find({ user: user._id, completed: true, dateKey: { $gte: startKey, $lte: todayKey } }).select('dateKey'),
    FocusSession.find({ user: user._id, sessionType: 'work', dateKey: { $gte: startKey, $lte: todayKey } }).select('dateKey actualMinutes'),
  ]);

  const map = {};
  for (const d of getDateKeysInRange(startKey, todayKey)) {
    map[d] = { dateKey: d, count: 0, tasks: 0, habits: 0, focusMinutes: 0 };
  }
  for (const t of tasks) {
    if (map[t.scheduledDate]) {
      map[t.scheduledDate].tasks += 1;
      map[t.scheduledDate].count += 1;
    }
  }
  for (const l of habitLogs) {
    if (map[l.dateKey]) {
      map[l.dateKey].habits += 1;
      map[l.dateKey].count += 1;
    }
  }
  for (const f of focusSessions) {
    if (map[f.dateKey]) {
      map[f.dateKey].focusMinutes += f.actualMinutes || 0;
      map[f.dateKey].count += 1;
    }
  }

  return Object.values(map);
};

export const getCalendarRange = async (user, startKey, endKey) => {
  const [tasks, habitLogs, projects, goals, dailyReviews, weeklyReviews] = await Promise.all([
    Task.find({ user: user._id, scheduledDate: { $gte: startKey, $lte: endKey } }),
    HabitLog.find({ user: user._id, dateKey: { $gte: startKey, $lte: endKey }, completed: true }).populate('habit', 'name color'),
    Project.find({ user: user._id, deadline: { $gte: startKey, $lte: endKey } }).select('name deadline status priority'),
    Goal.find({ user: user._id }).select('title targetDate milestones status'),
    DailyReview.find({ user: user._id, dateKey: { $gte: startKey, $lte: endKey } }).select('dateKey biggestAchievement'),
    WeeklyReview.find({ user: user._id, weekStartKey: { $gte: startKey, $lte: endKey } }).select('weekStartKey weekEndKey'),
  ]);

  const milestones = [];
  for (const g of goals) {
    for (const m of g.milestones || []) {
      if (m.targetDate && m.targetDate >= startKey && m.targetDate <= endKey) {
        milestones.push({
          goalId: g._id,
          goalTitle: g.title,
          title: m.title,
          dateKey: m.targetDate,
          completed: m.completed,
        });
      }
    }
  }

  return { tasks, habitLogs, projects, milestones, dailyReviews, weeklyReviews };
};

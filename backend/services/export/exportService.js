import User from '../../models/User.js';
import AICredential from '../../models/AICredential.js';
import Task from '../../models/Task.js';
import Habit from '../../models/Habit.js';
import HabitLog from '../../models/HabitLog.js';
import Goal from '../../models/Goal.js';
import Project from '../../models/Project.js';
import FocusSession from '../../models/FocusSession.js';
import Journal from '../../models/Journal.js';
import DailyReview from '../../models/DailyReview.js';
import WeeklyReview from '../../models/WeeklyReview.js';
import MonthlyReview from '../../models/MonthlyReview.js';
import UserAchievement from '../../models/UserAchievement.js';
import Notification from '../../models/Notification.js';
import AIUsage from '../../models/AIUsage.js';
import TomorrowPlan from '../../models/TomorrowPlan.js';
import TimeCapsule from '../../models/TimeCapsule.js';

export const exportUserDataJSON = async (user) => {
  const [
    tasks,
    habits,
    habitLogs,
    goals,
    projects,
    focusSessions,
    journals,
    dailyReviews,
    weeklyReviews,
    monthlyReviews,
    achievements,
    timeCapsules,
  ] = await Promise.all([
    Task.find({ user: user._id }).lean(),
    Habit.find({ user: user._id }).lean(),
    HabitLog.find({ user: user._id }).lean(),
    Goal.find({ user: user._id }).lean(),
    Project.find({ user: user._id }).lean(),
    FocusSession.find({ user: user._id }).lean(),
    Journal.find({ user: user._id }).lean(),
    DailyReview.find({ user: user._id }).lean(),
    WeeklyReview.find({ user: user._id }).lean(),
    MonthlyReview.find({ user: user._id }).lean(),
    UserAchievement.find({ user: user._id }).populate('achievement').lean(),
    TimeCapsule.find({ user: user._id }).lean(),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    platform: 'DAYFORGE',
    profile: user.toSafeJSON(),
    tasks,
    habits,
    habitLogs,
    goals,
    projects,
    focusSessions,
    journals,
    dailyReviews,
    weeklyReviews,
    monthlyReviews,
    achievements,
    timeCapsules,
  };
};

const csvEscape = (v) => {
  const str = String(v ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportTasksCSV = async (userId) => {
  const tasks = await Task.find({ user: userId }).sort({ scheduledDate: -1 }).lean();
  const headers = [
    'Title',
    'Category',
    'Priority',
    'Status',
    'ScheduledDate',
    'ScheduledTime',
    'Deadline',
    'EstimatedMinutes',
    'ActualMinutes',
    'Tags',
  ];
  const rows = tasks.map((t) =>
    [
      t.title,
      t.category,
      t.priority,
      t.status,
      t.scheduledDate || '',
      t.scheduledTime || '',
      t.deadline || '',
      t.estimatedDuration,
      t.actualDuration,
      (t.tags || []).join('; '),
    ]
      .map(csvEscape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
};

export const globalSearch = async (userId, query) => {
  const q = String(query || '').trim();
  if (!q) return { tasks: [], habits: [], projects: [], goals: [], journals: [] };
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const [tasks, habits, projects, goals, journals] = await Promise.all([
    Task.find({ user: userId, $or: [{ title: regex }, { description: regex }, { tags: regex }] }).limit(10),
    Habit.find({ user: userId, $or: [{ name: regex }, { description: regex }] }).limit(10),
    Project.find({ user: userId, $or: [{ name: regex }, { description: regex }] }).limit(10),
    Goal.find({ user: userId, $or: [{ title: regex }, { description: regex }] }).limit(10),
    Journal.find({
      user: userId,
      $or: [{ biggestAchievement: regex }, { lessonsLearned: regex }, { freeFormNotes: regex }],
    })
      .select('dateKey mood biggestAchievement lessonsLearned')
      .limit(10),
  ]);

  return { tasks, habits, projects, goals, journals };
};

export const deleteAllUserData = async (userId) => {
  await Promise.all([
    AICredential.deleteMany({ user: userId }),
    Task.deleteMany({ user: userId }),
    Habit.deleteMany({ user: userId }),
    HabitLog.deleteMany({ user: userId }),
    Goal.deleteMany({ user: userId }),
    Project.deleteMany({ user: userId }),
    FocusSession.deleteMany({ user: userId }),
    Journal.deleteMany({ user: userId }),
    DailyReview.deleteMany({ user: userId }),
    WeeklyReview.deleteMany({ user: userId }),
    MonthlyReview.deleteMany({ user: userId }),
    UserAchievement.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    AIUsage.deleteMany({ user: userId }),
    TomorrowPlan.deleteMany({ user: userId }),
    TimeCapsule.deleteMany({ user: userId }),
    User.deleteOne({ _id: userId }),
  ]);
};

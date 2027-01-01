import FocusSession from '../models/FocusSession.js';
import Task from '../models/Task.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { formatDateKey } from '../utils/dateUtils.js';
import {
  awardXP,
  evaluateAchievementsAndBests,
  XP_REWARDS,
} from '../services/gamification/gamificationService.js';

export const completeFocusSession = asyncHandler(async (req, res) => {
  const { task, mode, sessionType, plannedMinutes, actualMinutes, startedAt, completedAt, notes } = req.body;
  const completed = completedAt ? new Date(completedAt) : new Date();
  const started = startedAt ? new Date(startedAt) : new Date(completed.getTime() - actualMinutes * 60000);
  const dateKey = formatDateKey(completed, req.user.timezone);

  const session = await FocusSession.create({
    user: req.user._id,
    task: task || null,
    mode,
    sessionType,
    plannedMinutes,
    actualMinutes,
    dateKey,
    startedAt: started,
    completedAt: completed,
    notes,
    xpAwarded: sessionType === 'work',
  });

  let xpResult = null;
  let unlockedAchievements = [];
  if (sessionType === 'work') {
    if (task) {
      await Task.updateOne({ _id: task, user: req.user._id }, { $inc: { actualDuration: actualMinutes } });
    }
    xpResult = await awardXP(req.user._id, XP_REWARDS.FOCUS_SESSION);
    unlockedAchievements = await evaluateAchievementsAndBests(req.user._id);
  }

  return sendCreated(res, { session, xpResult, unlockedAchievements }, 'Focus session recorded');
});

export const getFocusHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Number(req.query.limit) || 30);
  const [sessions, totals] = await Promise.all([
    FocusSession.find({ user: req.user._id })
      .populate('task', 'title category')
      .sort({ completedAt: -1 })
      .limit(limit),
    FocusSession.aggregate([
      { $match: { user: req.user._id, sessionType: 'work' } },
      {
        $group: {
          _id: null,
          totalMinutes: { $sum: '$actualMinutes' },
          totalSessions: { $sum: 1 },
        },
      },
    ]),
  ]);

  return sendSuccess(res, {
    sessions,
    summary: {
      totalMinutes: totals[0]?.totalMinutes || 0,
      totalHours: Number(((totals[0]?.totalMinutes || 0) / 60).toFixed(1)),
      totalSessions: totals[0]?.totalSessions || 0,
    },
  });
});

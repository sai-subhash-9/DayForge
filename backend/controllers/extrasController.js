import Achievement from '../models/Achievement.js';
import UserAchievement from '../models/UserAchievement.js';
import Notification from '../models/Notification.js';
import TimeCapsule from '../models/TimeCapsule.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { formatDateKey } from '../utils/dateUtils.js';
import { globalSearch } from '../services/export/exportService.js';
import {
  calculateLevelFromXP,
  ensureAchievementCatalogSeeded,
} from '../services/gamification/gamificationService.js';

export const getAchievements = asyncHandler(async (req, res) => {
  await ensureAchievementCatalogSeeded();
  const [catalog, unlocked] = await Promise.all([
    Achievement.find().sort({ xpReward: 1 }),
    UserAchievement.find({ user: req.user._id }),
  ]);

  const unlockedMap = new Map(unlocked.map((u) => [u.code, u.unlockedAt]));
  const items = catalog.map((a) => ({
    ...a.toObject(),
    unlocked: unlockedMap.has(a.code),
    unlockedAt: unlockedMap.get(a.code) || null,
  }));

  return sendSuccess(res, {
    levelInfo: calculateLevelFromXP(req.user.xp),
    personalBests: req.user.personalBests,
    achievements: items,
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30);
  return sendSuccess(res, { notifications });
});

export const markNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  return sendSuccess(res, null, 'Notifications marked read');
});

export const searchAll = asyncHandler(async (req, res) => {
  const results = await globalSearch(req.user._id, req.query.q);
  return sendSuccess(res, results);
});

export const getTimeCapsules = asyncHandler(async (req, res) => {
  const todayKey = formatDateKey(new Date(), req.user.timezone);
  const capsules = await TimeCapsule.find({ user: req.user._id }).sort({ unlockDate: 1 });

  const masked = capsules.map((c) => {
    const isUnlocked = c.unlockDate <= todayKey;
    return {
      _id: c._id,
      title: c.title,
      unlockDate: c.unlockDate,
      isUnlocked,
      openedAt: c.openedAt,
      createdAt: c.createdAt,
      message: isUnlocked ? c.message : null,
    };
  });

  return sendSuccess(res, { capsules: masked, todayKey });
});

export const createTimeCapsule = asyncHandler(async (req, res) => {
  const capsule = await TimeCapsule.create({ ...req.body, user: req.user._id });
  return sendCreated(res, { capsule }, 'Time capsule sealed');
});

export const deleteTimeCapsule = asyncHandler(async (req, res) => {
  const capsule = await TimeCapsule.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!capsule) throw new AppError('Time capsule not found', 404, 'CAPSULE_NOT_FOUND');
  return sendSuccess(res, null, 'Time capsule deleted');
});

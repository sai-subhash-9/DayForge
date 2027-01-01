import Journal from '../models/Journal.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { formatDateKey } from '../utils/dateUtils.js';

export const getJournals = asyncHandler(async (req, res) => {
  const { search, startDate, endDate, milestone } = req.query;
  const filter = { user: req.user._id };
  if (milestone === 'true') filter.isMilestone = true;
  if (startDate || endDate) {
    filter.dateKey = {};
    if (startDate) filter.dateKey.$gte = startDate;
    if (endDate) filter.dateKey.$lte = endDate;
  }
  if (search) {
    const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { biggestAchievement: regex },
      { highlights: regex },
      { biggestChallenge: regex },
      { lessonsLearned: regex },
      { freeFormNotes: regex },
      { tags: regex },
    ];
  }
  const entries = await Journal.find(filter).sort({ dateKey: -1 }).limit(150);
  return sendSuccess(res, { entries });
});

export const upsertJournal = asyncHandler(async (req, res) => {
  const dateKey = req.body.dateKey || formatDateKey(new Date(), req.user.timezone);
  const entry = await Journal.findOneAndUpdate(
    { user: req.user._id, dateKey },
    { ...req.body, user: req.user._id, dateKey },
    { upsert: true, new: true }
  );
  return sendSuccess(res, { entry }, 'Journal entry saved');
});

export const deleteJournal = asyncHandler(async (req, res) => {
  const entry = await Journal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!entry) throw new AppError('Journal entry not found', 404, 'JOURNAL_NOT_FOUND');
  return sendSuccess(res, null, 'Journal entry deleted');
});

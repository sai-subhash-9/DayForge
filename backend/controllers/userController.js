import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';
import { clearAuthCookie } from '../middleware/auth.js';
import {
  deleteAllUserData,
  exportTasksCSV,
  exportUserDataJSON,
} from '../services/export/exportService.js';

export const getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toSafeJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = req.body;
  const user = req.user;

  const directFields = [
    'fullName',
    'displayName',
    'timezone',
    'theme',
    'dailyAvailableHours',
    'weekStartsOn',
    'categories',
    'personalGoalsSummary',
    'onboardingCompleted',
  ];

  for (const field of directFields) {
    if (updates[field] !== undefined) user[field] = updates[field];
  }
  if (updates.aiSettings) {
    user.aiSettings = { ...user.aiSettings.toObject(), ...updates.aiSettings };
  }
  if (updates.pomodoroSettings) {
    user.pomodoroSettings = { ...user.pomodoroSettings.toObject(), ...updates.pomodoroSettings };
  }

  await user.save();
  return sendSuccess(res, { user: user.toSafeJSON() }, 'Profile updated');
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const userWithPass = await User.findById(req.user._id).select('+passwordHash');
  if (!userWithPass || !(await userWithPass.comparePassword(password))) {
    throw new AppError('Incorrect password. Account deletion cancelled.', 401, 'INVALID_PASSWORD');
  }

  await deleteAllUserData(req.user._id);
  clearAuthCookie(res);
  return sendSuccess(res, null, 'Your account and all associated data have been permanently deleted.');
});

export const exportData = asyncHandler(async (req, res) => {
  const format = (req.query.format || 'json').toLowerCase();
  if (format === 'csv') {
    const csv = await exportTasksCSV(req.user._id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="dayforge-tasks-export.csv"');
    return res.status(200).send(csv);
  }

  const data = await exportUserDataJSON(req.user);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="dayforge-backup.json"');
  return res.status(200).send(JSON.stringify(data, null, 2));
});

import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { signAuthToken, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { issueCsrfToken } from '../middleware/csrf.js';
import { ensureAchievementCatalogSeeded } from '../services/gamification/gamificationService.js';

export const getCsrfToken = (req, res) => {
  const token = issueCsrfToken(res);
  return sendSuccess(res, { csrfToken: token });
};

export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    fullName,
    displayName: fullName.split(' ')[0],
    email,
    passwordHash,
  });

  await ensureAchievementCatalogSeeded();
  const token = signAuthToken(user._id, false);
  setAuthCookie(res, token, false);
  const csrfToken = issueCsrfToken(res);

  return sendCreated(res, { user: user.toSafeJSON(), csrfToken, token }, 'Account created successfully');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user._id, Boolean(rememberMe));
  setAuthCookie(res, token, Boolean(rememberMe));
  const csrfToken = issueCsrfToken(res);

  return sendSuccess(res, { user: user.toSafeJSON(), csrfToken, token }, 'Logged in successfully');
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, null, 'Logged out successfully');
});

export const getMe = asyncHandler(async (req, res) => {
  const csrfToken = issueCsrfToken(res);
  return sendSuccess(res, { user: req.user.toSafeJSON(), csrfToken });
});

import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) =>
  (raw || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dayforge',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
  cookieSameSite: process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === 'production' ? 'none' : 'lax'),
  cookieDomain: process.env.COOKIE_DOMAIN || undefined,
  frontendOrigins: parseOrigins(process.env.FRONTEND_ORIGIN),
  appEncryptionKey: process.env.APP_ENCRYPTION_KEY || '',
  geminiApiBaseUrl: (process.env.GEMINI_API_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
  defaultAiModel: process.env.DEFAULT_AI_MODEL || 'gemini-2.0-flash',
  aiRequestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS) || 45000,
  aiMaxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS) || 4096,
  aiCacheTtlMs: Number(process.env.AI_CACHE_TTL_MS) || 300000,
};

export const AVAILABLE_GEMINI_MODELS = [
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Recommended)', description: 'Fast, accurate & generous free tier' },
  { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash-Lite', description: 'Ultra-fast & lightweight for quick notes' },
  { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', description: 'Reliable general-purpose model' },
  { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', description: 'Deep reasoning for complex reviews & notes' },
];

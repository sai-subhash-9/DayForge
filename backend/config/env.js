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
  xaiApiBaseUrl: (process.env.XAI_API_BASE_URL || 'https://api.x.ai/v1').replace(/\/+$/, ''),
  defaultAiModel: process.env.DEFAULT_AI_MODEL || 'grok-4.7',
  aiRequestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS) || 45000,
  aiMaxOutputTokens: Number(process.env.AI_MAX_OUTPUT_TOKENS) || 2048,
  aiCacheTtlMs: Number(process.env.AI_CACHE_TTL_MS) || 300000,
};

export const AVAILABLE_GROK_MODELS = [
  { id: 'grok-4.7', label: 'Grok 4.7 (Recommended)', description: 'Latest flagship reasoning & coaching model' },
  { id: 'grok-4', label: 'Grok 4', description: 'High-depth analytical reasoning' },
  { id: 'grok-4-fast', label: 'Grok 4 Fast', description: 'Low-latency daily planning & quick insights' },
  { id: 'grok-3', label: 'Grok 3', description: 'Reliable previous-generation model' },
  { id: 'grok-3-mini', label: 'Grok 3 Mini', description: 'Lightweight & cost-efficient' },
];

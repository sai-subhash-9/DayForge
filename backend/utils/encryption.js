import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Derives a deterministic 32-byte key from APP_ENCRYPTION_KEY.
 * Supports 64-char hex keys directly or arbitrary high-entropy passphrases via SHA-256.
 */
export const deriveKey = (rawSecret = process.env.APP_ENCRYPTION_KEY || env.appEncryptionKey) => {
  if (!rawSecret || rawSecret.length < 16) {
    throw new AppError(
      'Server encryption key is not configured. Set APP_ENCRYPTION_KEY in the backend environment.',
      500,
      'ENCRYPTION_KEY_MISSING'
    );
  }
  if (/^[0-9a-fA-F]{64}$/.test(rawSecret)) {
    return Buffer.from(rawSecret, 'hex');
  }
  return crypto.createHash('sha256').update(rawSecret, 'utf8').digest();
};

export const encryptSecret = (plaintext, rawSecret = process.env.APP_ENCRYPTION_KEY || env.appEncryptionKey) => {
  if (typeof plaintext !== 'string' || !plaintext.trim()) {
    throw new AppError('Secret value must be a non-empty string.', 400, 'INVALID_SECRET');
  }
  const key = deriveKey(rawSecret);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext.trim(), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedKey: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
};

export const decryptSecret = ({ encryptedKey, iv, authTag }, rawSecret = process.env.APP_ENCRYPTION_KEY || env.appEncryptionKey) => {
  if (!encryptedKey || !iv || !authTag) {
    throw new AppError('Stored credential payload is incomplete.', 500, 'CORRUPT_CREDENTIAL');
  }
  const key = deriveKey(rawSecret);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(authTag, 'base64'));
  try {
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedKey, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    throw new AppError(
      'Unable to decrypt saved API key. Please re-enter your Grok API key in Settings.',
      500,
      'DECRYPTION_FAILED'
    );
  }
};

export const maskApiKey = (rawKey) => {
  const trimmed = String(rawKey || '').trim();
  if (trimmed.length <= 8) {
    return {
      keyPrefix: trimmed.slice(0, 2),
      keyLast4: trimmed.slice(-2),
      masked: `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`,
    };
  }
  const keyPrefix = trimmed.slice(0, 4);
  const keyLast4 = trimmed.slice(-4);
  return {
    keyPrefix,
    keyLast4,
    masked: `${keyPrefix}••••••••${keyLast4}`,
  };
};

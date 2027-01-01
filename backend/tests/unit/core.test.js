import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { encryptSecret, decryptSecret, maskApiKey } from '../../utils/encryption.js';
import {
  addDaysToDateKey,
  calculateStreaks,
  getWeekRange,
  matchesRecurrenceOnDate,
} from '../../utils/dateUtils.js';
import {
  computeConsistencyScore,
  classifyCategoryPerformance,
} from '../../services/analytics/analyticsService.js';
import { calculateLevelFromXP, getTaskXpAmount } from '../../services/gamification/gamificationService.js';

test('AES-256-GCM encryption roundtrip, IV randomness, tamper detection, and masking', () => {
  const masterKey = crypto.randomBytes(32).toString('hex');
  const rawKey = 'xai-test-secret-key-9876543210abcdef';

  const enc1 = encryptSecret(rawKey, masterKey);
  const enc2 = encryptSecret(rawKey, masterKey);

  assert.notEqual(enc1.encryptedKey, rawKey);
  assert.notEqual(enc1.iv, enc2.iv, 'Each encryption must use a fresh random IV');
  assert.equal(decryptSecret(enc1, masterKey), rawKey);
  assert.equal(decryptSecret(enc2, masterKey), rawKey);

  // Tampering with authTag must fail decryption
  assert.throws(() => {
    decryptSecret({ ...enc1, authTag: Buffer.alloc(16).toString('base64') }, masterKey);
  });

  const masked = maskApiKey(rawKey);
  assert.equal(masked.keyPrefix, 'xai-');
  assert.equal(masked.keyLast4, 'cdef');
  assert.equal(masked.masked, 'xai-••••••••cdef');
});

test('Habit streak calculation handles consecutive days and graceful mid-day continuity', () => {
  const dates = ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-29', '2026-12-30'];
  const streaks = calculateStreaks(dates, '2026-12-31');
  assert.equal(streaks.longestStreak, 3);
  assert.equal(streaks.currentStreak, 2);

  const todayDone = calculateStreaks([...dates, '2026-12-31'], '2026-12-31');
  assert.equal(todayDone.currentStreak, 3);
});

test('Recurring task matcher supports daily, weekly, weekdays, and monthly schedules', () => {
  assert.equal(matchesRecurrenceOnDate({ frequency: 'daily', interval: 2 }, '2026-12-01', '2026-12-03'), true);
  assert.equal(matchesRecurrenceOnDate({ frequency: 'daily', interval: 2 }, '2026-12-01', '2026-12-02'), false);
  assert.equal(matchesRecurrenceOnDate({ frequency: 'weekly', interval: 1 }, '2026-12-01', '2026-12-08'), true);
  assert.equal(matchesRecurrenceOnDate({ frequency: 'weekdays', weekdays: [1, 3, 5] }, '2026-12-01', '2026-12-02'), true); // Wed
  assert.equal(matchesRecurrenceOnDate({ frequency: 'monthly', dayOfMonth: 31 }, '2026-01-31', '2026-02-28'), true);
});

test('Week range respects Monday vs Sunday week start', () => {
  const mon = getWeekRange('2026-12-31', 'monday'); // Thursday
  assert.equal(mon.startKey, '2026-12-28');
  assert.equal(mon.endKey, '2027-01-03');
  const sun = getWeekRange('2026-12-31', 'sunday');
  assert.equal(sun.startKey, '2026-12-27');
  assert.equal(sun.endKey, '2027-01-02');
  assert.equal(addDaysToDateKey('2026-12-31', 1), '2027-01-01');
});

test('Consistency score & category classifier distinguish insufficient data from poor performance', () => {
  const res = computeConsistencyScore({
    taskCompletionRate: 80,
    habitAdherenceRate: 60,
    activeDaysRatio: 100,
    reviewParticipationRate: 50,
  });
  assert.equal(res.score, 74); // 28 + 21 + 20 + 5

  const insufficient = classifyCategoryPerformance({ totalItems: 1, completionRate: 0 });
  assert.equal(insufficient.status, 'insufficient_data');
  assert.equal(insufficient.label, 'Insufficient tracking');

  const weak = classifyCategoryPerformance({ totalItems: 5, completionRate: 20 });
  assert.equal(weak.status, 'needs_attention');

  const strong = classifyCategoryPerformance({ totalItems: 6, completionRate: 83 });
  assert.equal(strong.status, 'strong');
});

test('XP & level curve calculations are deterministic', () => {
  assert.equal(getTaskXpAmount('medium'), 10);
  assert.equal(getTaskXpAmount('high'), 20);
  assert.equal(getTaskXpAmount('critical'), 20);
  assert.equal(calculateLevelFromXP(0).level, 1);
  assert.equal(calculateLevelFromXP(100).level, 2);
  assert.equal(calculateLevelFromXP(250).level, 3);
});

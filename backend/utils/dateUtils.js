/**
 * Timezone-aware date key helpers (YYYY-MM-DD) using native Intl API.
 */
export const formatDateKey = (date = new Date(), timeZone = 'UTC') => {
  const d = date instanceof Date ? date : new Date(date);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${day}`;
  } catch {
    return d.toISOString().slice(0, 10);
  }
};

export const parseDateKey = (dateKey) => {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
};

export const addDaysToDateKey = (dateKey, deltaDays) => {
  const d = parseDateKey(dateKey);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
};

export const getWeekdayFromDateKey = (dateKey) => parseDateKey(dateKey).getUTCDay(); // 0=Sun..6=Sat

export const getDateKeysInRange = (startKey, endKey) => {
  const keys = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 400) {
    keys.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
    guard += 1;
  }
  return keys;
};

export const getWeekRange = (referenceDateKey, weekStartsOn = 'monday') => {
  const dow = getWeekdayFromDateKey(referenceDateKey);
  const startDow = weekStartsOn === 'sunday' ? 0 : 1;
  const diffToStart = (dow - startDow + 7) % 7;
  const startKey = addDaysToDateKey(referenceDateKey, -diffToStart);
  const endKey = addDaysToDateKey(startKey, 6);
  return { startKey, endKey };
};

export const getMonthRange = (referenceDateKey) => {
  const [y, m] = referenceDateKey.split('-').map(Number);
  const startKey = `${y}-${String(m).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const endKey = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { startKey, endKey, monthKey: `${y}-${String(m).padStart(2, '0')}` };
};

export const getPreviousMonthRange = (referenceDateKey) => {
  const [y, m] = referenceDateKey.split('-').map(Number);
  const prevDate = new Date(Date.UTC(y, m - 2, 15));
  return getMonthRange(prevDate.toISOString().slice(0, 10));
};

export const calculateStreaks = (completedDateKeys, todayKey) => {
  const uniqueSorted = [...new Set(completedDateKeys)].sort();
  if (uniqueSorted.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const expectedNext = addDaysToDateKey(uniqueSorted[i - 1], 1);
    if (uniqueSorted[i] === expectedNext) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak counts back from today or yesterday (graceful: doesn't zero out mid-day)
  const completedSet = new Set(uniqueSorted);
  let anchor = completedSet.has(todayKey) ? todayKey : addDaysToDateKey(todayKey, -1);
  let currentStreak = 0;
  while (completedSet.has(anchor)) {
    currentStreak += 1;
    anchor = addDaysToDateKey(anchor, -1);
  }

  return { currentStreak, longestStreak };
};

export const matchesRecurrenceOnDate = (recurrence, startDateKey, targetDateKey) => {
  if (!recurrence || !recurrence.frequency) return false;
  if (targetDateKey < startDateKey) return false;
  if (recurrence.endDate && targetDateKey > recurrence.endDate) return false;

  const interval = Math.max(1, Number(recurrence.interval) || 1);
  const start = parseDateKey(startDateKey);
  const target = parseDateKey(targetDateKey);
  const diffDays = Math.round((target - start) / 86400000);

  switch (recurrence.frequency) {
    case 'daily':
      return diffDays % interval === 0;
    case 'weekly': {
      const diffWeeks = Math.floor(diffDays / 7);
      return diffWeeks % interval === 0 && start.getUTCDay() === target.getUTCDay();
    }
    case 'weekdays': {
      const allowed = Array.isArray(recurrence.weekdays) && recurrence.weekdays.length
        ? recurrence.weekdays
        : [1, 2, 3, 4, 5];
      return allowed.includes(target.getUTCDay());
    }
    case 'monthly': {
      const targetDay = recurrence.dayOfMonth || start.getUTCDate();
      const monthsDiff =
        (target.getUTCFullYear() - start.getUTCFullYear()) * 12 +
        (target.getUTCMonth() - start.getUTCMonth());
      const lastDayOfTargetMonth = new Date(
        Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
      ).getUTCDate();
      const clampedDay = Math.min(targetDay, lastDayOfTargetMonth);
      return monthsDiff >= 0 && monthsDiff % interval === 0 && target.getUTCDate() === clampedDay;
    }
    case 'custom': {
      if (Array.isArray(recurrence.weekdays) && recurrence.weekdays.length) {
        const diffWeeks = Math.floor(diffDays / 7);
        return diffWeeks % interval === 0 && recurrence.weekdays.includes(target.getUTCDay());
      }
      return diffDays % interval === 0;
    }
    default:
      return false;
  }
};

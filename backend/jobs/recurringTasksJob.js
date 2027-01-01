import User from '../models/User.js';
import { formatDateKey } from '../utils/dateUtils.js';
import { materializeRecurringTasksForDate } from '../services/tasks/recurrenceService.js';

export const startRecurringTasksJob = () => {
  const run = async () => {
    try {
      const users = await User.find().select('_id timezone');
      for (const u of users) {
        const todayKey = formatDateKey(new Date(), u.timezone || 'UTC');
        await materializeRecurringTasksForDate(u._id, todayKey);
      }
    } catch (err) {
      console.error('[DAYFORGE JOB] Recurring task sync error:', err.message);
    }
  };

  // Run every 60 minutes without blocking process exit
  const interval = setInterval(run, 60 * 60 * 1000);
  interval.unref();
  return interval;
};

import Task from '../../models/Task.js';
import { matchesRecurrenceOnDate } from '../../utils/dateUtils.js';

/**
 * Ensures recurring tasks have materialized occurrences for targetDateKey
 * without ever creating duplicate occurrences (enforced by unique occurrenceKey).
 */
export const materializeRecurringTasksForDate = async (userId, targetDateKey) => {
  const templates = await Task.find({
    user: userId,
    isRecurring: true,
    recurrenceParentId: null,
    'recurrence.frequency': { $exists: true },
  });

  const created = [];
  for (const tpl of templates) {
    const startKey = tpl.scheduledDate || tpl.createdAt.toISOString().slice(0, 10);
    if (targetDateKey === startKey) continue; // Template itself covers start date
    if (!matchesRecurrenceOnDate(tpl.recurrence, startKey, targetDateKey)) continue;

    const occurrenceKey = `${tpl._id}:${targetDateKey}`;
    const exists = await Task.findOne({ user: userId, occurrenceKey }).select('_id');
    if (exists) continue;

    try {
      const instance = await Task.create({
        user: userId,
        title: tpl.title,
        description: tpl.description,
        category: tpl.category,
        priority: tpl.priority,
        estimatedDuration: tpl.estimatedDuration,
        scheduledDate: targetDateKey,
        scheduledTime: tpl.scheduledTime,
        deadline: targetDateKey,
        status: 'pending',
        notes: tpl.notes,
        tags: tpl.tags,
        subtasks: tpl.subtasks.map((s) => ({ title: s.title, completed: false })),
        project: tpl.project,
        goal: tpl.goal,
        isRecurring: false,
        recurrenceParentId: tpl._id,
        occurrenceKey,
      });
      created.push(instance);
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  return created;
};

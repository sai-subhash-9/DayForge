import { z } from 'zod';

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

const subtaskInput = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  completed: z.boolean().optional().default(false),
});

const recurrenceInput = z
  .object({
    frequency: z.enum(['daily', 'weekly', 'weekdays', 'monthly', 'custom']),
    interval: z.number().int().min(1).max(365).optional().default(1),
    weekdays: z.array(z.number().int().min(0).max(6)).optional(),
    dayOfMonth: z.number().int().min(1).max(31).optional(),
    endDate: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  })
  .optional();

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().max(60).optional().default('Personal'),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional().default('medium'),
  estimatedDuration: z.number().min(0).max(1440).optional().default(30),
  actualDuration: z.number().min(0).max(1440).optional().default(0),
  scheduledDate: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  scheduledTime: z.string().max(10).optional().default(''),
  deadline: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped', 'rescheduled']).optional().default('pending'),
  isTopThree: z.boolean().optional().default(false),
  order: z.number().int().optional().default(0),
  notes: z.string().max(4000).optional().default(''),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
  subtasks: z.array(subtaskInput).max(50).optional().default([]),
  project: z.string().nullable().optional(),
  goal: z.string().nullable().optional(),
  isRecurring: z.boolean().optional().default(false),
  recurrence: recurrenceInput,
});

export const updateTaskSchema = createTaskSchema.partial();

export const updateTaskStatusSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'skipped', 'rescheduled']),
  actualDuration: z.number().min(0).max(1440).optional(),
  scheduledDate: z.string().regex(dateKeyRegex).optional(),
});

export const bulkTaskSchema = z.object({
  taskIds: z.array(z.string().min(1)).min(1).max(100),
  action: z.enum(['complete', 'delete', 'reschedule', 'set_priority', 'skip']),
  scheduledDate: z.string().regex(dateKeyRegex).optional(),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional(),
});

export const reorderTasksSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(200),
});

export const tomorrowPlanSchema = z.object({
  dateKey: z.string().regex(dateKeyRegex),
  dailyIntention: z.string().max(500).optional().default(''),
  notes: z.string().max(3000).optional().default(''),
  topThreeTaskIds: z.array(z.string()).max(3).optional().default([]),
  selectedHabitIds: z.array(z.string()).optional().default([]),
});

export const carryForwardSchema = z.object({
  taskIds: z.array(z.string().min(1)).min(1).max(100),
  targetDateKey: z.string().regex(dateKeyRegex),
});

import { z } from 'zod';

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createHabitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required').max(120),
  description: z.string().trim().max(500).optional().default(''),
  category: z.string().trim().max(60).optional().default('Personal Development'),
  frequency: z.enum(['daily', 'weekly', 'weekdays', 'custom']).optional().default('daily'),
  customDays: z.array(z.number().int().min(0).max(6)).optional().default([0, 1, 2, 3, 4, 5, 6]),
  target: z.number().min(1).max(1000).optional().default(1),
  targetUnit: z.string().trim().max(40).optional().default('times'),
  startDate: z.string().regex(dateKeyRegex).optional(),
  endDate: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  icon: z.string().max(40).optional().default('CheckCircle2'),
  color: z.string().max(20).optional().default('#7c6cf0'),
  status: z.enum(['active', 'paused', 'archived']).optional().default('active'),
  goal: z.string().nullable().optional(),
});

export const updateHabitSchema = createHabitSchema.partial();

export const logHabitSchema = z.object({
  dateKey: z.string().regex(dateKeyRegex).optional(),
  completed: z.boolean().optional().default(true),
  value: z.number().min(0).max(10000).optional().default(1),
  notes: z.string().max(500).optional().default(''),
});

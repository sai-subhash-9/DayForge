import { z } from 'zod';

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(180),
  description: z.string().trim().max(2000).optional().default(''),
  type: z.enum(['short-term', 'medium-term', 'long-term']).optional().default('medium-term'),
  category: z.string().trim().max(60).optional().default('Personal Development'),
  startDate: z.string().regex(dateKeyRegex),
  targetDate: z.string().regex(dateKeyRegex),
  progressMode: z.enum(['manual', 'milestone']).optional().default('milestone'),
  progressPercentage: z.number().min(0).max(100).optional().default(0),
  milestones: z
    .array(
      z.object({
        _id: z.string().optional(),
        title: z.string().trim().min(1).max(200),
        targetDate: z.string().optional().default(''),
        completed: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  status: z.enum(['active', 'completed', 'paused', 'abandoned']).optional().default('active'),
  notes: z.string().max(4000).optional().default(''),
});

export const updateGoalSchema = createGoalSchema.partial();

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(150),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().max(60).optional().default('Education and Projects'),
  startDate: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  deadline: z.string().regex(dateKeyRegex).optional().or(z.literal('')),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional().default('medium'),
  status: z.enum(['planning', 'active', 'on_hold', 'completed', 'archived']).optional().default('active'),
  goal: z.string().nullable().optional(),
  milestones: z
    .array(
      z.object({
        _id: z.string().optional(),
        title: z.string().trim().min(1).max(200),
        dueDate: z.string().optional().default(''),
        completed: z.boolean().optional().default(false),
      })
    )
    .optional()
    .default([]),
  notes: z.string().max(4000).optional().default(''),
});

export const updateProjectSchema = createProjectSchema.partial();

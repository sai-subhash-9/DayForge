import { z } from 'zod';

export const saveApiKeySchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(12, 'API key appears too short')
    .max(256, 'API key appears too long'),
  validateNow: z.boolean().optional().default(true),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000),
      })
    )
    .max(12)
    .optional()
    .default([]),
  includeJournals: z.boolean().optional().default(false),
});

export const aiTomorrowPlanSchema = z.object({
  targetDateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  fatigueLevel: z.enum(['low', 'moderate', 'high']).optional(),
  workloadPreference: z.enum(['light', 'balanced', 'intensive']).optional(),
  extraNotes: z.string().max(600).optional().default(''),
});

export const aiTaskPreviewSchema = z.object({
  prompt: z.string().trim().min(3, 'Describe the task you want to create').max(500),
});

// ── Structured AI Output Validation Schemas ────────────────────────────────────
export const aiDailyInsightOutputSchema = z.object({
  headline: z.string().min(3).max(160),
  insight: z.string().min(10).max(800),
  focusRecommendation: z.string().min(5).max(400),
  categorySpotlight: z.string().max(80).optional().default(''),
});

export const aiWeeklyReviewOutputSchema = z.object({
  weeklySummary: z.string(),
  biggestAchievements: z.array(z.string()).default([]),
  weakestAreas: z.array(z.string()).default([]),
  repeatedProblems: z.array(z.string()).default([]),
  positivePatterns: z.array(z.string()).default([]),
  recommendedAdjustments: z.array(z.string()).default([]),
  suggestedNextWeekPriorities: z.array(z.string()).default([]),
});

export const aiMonthlyReviewOutputSchema = z.object({
  personalProgress: z.string(),
  consistencyPatterns: z.array(z.string()).default([]),
  strongestCategories: z.array(z.string()).default([]),
  neglectedCategories: z.array(z.string()).default([]),
  goalDevelopment: z.string(),
  recurringObstacles: z.array(z.string()).default([]),
  practicalRecommendations: z.array(z.string()).default([]),
  monthOverMonthComparison: z.string(),
});

export const aiTomorrowPlanOutputSchema = z.object({
  dailyIntention: z.string(),
  estimatedTotalMinutes: z.number().min(0),
  rationale: z.string(),
  topThreePriorities: z.array(z.string()).max(3).default([]),
  proposedTasks: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        category: z.string().default('Personal'),
        priority: z.enum(['critical', 'high', 'medium', 'low']).default('medium'),
        estimatedDuration: z.number().min(5).max(480).default(30),
        scheduledTime: z.string().optional().default(''),
        reason: z.string().optional().default(''),
      })
    )
    .max(15),
  recommendedHabits: z.array(z.string()).default([]),
});

export const aiTaskPreviewOutputSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional().default(''),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  scheduledTime: z.string().max(10).optional().default(''),
  estimatedDuration: z.number().min(5).max(480).optional().default(30),
  category: z.string().max(60).optional().default('Personal'),
  priority: z.enum(['critical', 'high', 'medium', 'low']).optional().default('medium'),
  confidenceNote: z.string().max(300).optional().default(''),
});

import { z } from 'zod';

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;

export const focusCompleteSchema = z.object({
  task: z.string().nullable().optional(),
  mode: z.enum(['pomodoro', 'custom']).optional().default('pomodoro'),
  sessionType: z.enum(['work', 'short_break', 'long_break']).optional().default('work'),
  plannedMinutes: z.number().int().min(1).max(240),
  actualMinutes: z.number().int().min(1).max(240),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  notes: z.string().max(1000).optional().default(''),
});

export const journalUpsertSchema = z.object({
  dateKey: z.string().regex(dateKeyRegex).optional(),
  title: z.string().max(180).optional().default(''),
  mood: z.number().int().min(1).max(5).optional().default(3),
  energyLevel: z.number().int().min(1).max(5).optional().default(3),
  productivityRating: z.number().int().min(1).max(5).optional().default(3),
  biggestAchievement: z.string().max(1000).optional().default(''),
  highlights: z.array(z.string().trim().max(300)).max(20).optional().default([]),
  isMilestone: z.boolean().optional().default(false),
  biggestChallenge: z.string().max(1000).optional().default(''),
  lessonsLearned: z.string().max(1500).optional().default(''),
  distractions: z.string().max(1000).optional().default(''),
  tomorrowImprovements: z.string().max(1000).optional().default(''),
  freeFormNotes: z.string().max(10000).optional().default(''),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
});

export const dailyReviewSchema = z.object({
  dateKey: z.string().regex(dateKeyRegex).optional(),
  biggestAchievement: z.string().max(1000).optional().default(''),
  biggestMistake: z.string().max(1000).optional().default(''),
  lessonLearned: z.string().max(1500).optional().default(''),
  tomorrowTopThree: z.array(z.string().trim().max(200)).max(3).optional().default([]),
  dailyIntention: z.string().max(500).optional().default(''),
  notes: z.string().max(3000).optional().default(''),
});

export const weeklyReviewSchema = z.object({
  weekStartKey: z.string().regex(dateKeyRegex).optional(),
  wentWell: z.string().max(2000).optional().default(''),
  wentWrong: z.string().max(2000).optional().default(''),
  learned: z.string().max(2000).optional().default(''),
  stopDoing: z.string().max(1500).optional().default(''),
  continueDoing: z.string().max(1500).optional().default(''),
  nextWeekPriorities: z.array(z.string().trim().max(200)).max(10).optional().default([]),
  aiAnalysis: z.any().optional(),
});

export const monthlyReviewSchema = z.object({
  monthKey: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  overallPerformance: z.string().max(2000).optional().default(''),
  majorAchievements: z.string().max(2000).optional().default(''),
  missedGoals: z.string().max(2000).optional().default(''),
  personalDevelopment: z.string().max(2000).optional().default(''),
  productivityTrends: z.string().max(2000).optional().default(''),
  categoryAnalysis: z.string().max(2000).optional().default(''),
  nextMonthObjectives: z.array(z.string().trim().max(200)).max(10).optional().default([]),
  aiAnalysis: z.any().optional(),
});

export const timeCapsuleSchema = z.object({
  title: z.string().trim().min(1).max(140),
  message: z.string().trim().min(1).max(5000),
  unlockDate: z.string().regex(dateKeyRegex),
});

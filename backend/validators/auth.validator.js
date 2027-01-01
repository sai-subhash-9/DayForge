import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128)
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().optional(),
  })
  .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  displayName: z.string().trim().min(1).max(60).optional(),
  timezone: z.string().trim().min(2).max(80).optional(),
  theme: z.enum(['dark', 'light']).optional(),
  dailyAvailableHours: z.number().min(1).max(20).optional(),
  weekStartsOn: z.enum(['monday', 'sunday']).optional(),
  categories: z.array(z.string().trim().min(1).max(60)).min(1).max(15).optional(),
  personalGoalsSummary: z.array(z.string().trim().max(200)).max(10).optional(),
  onboardingCompleted: z.boolean().optional(),
  aiSettings: z
    .object({
      enabled: z.boolean().optional(),
      model: z.string().trim().min(2).max(80).optional(),
      shareJournalsWithAI: z.boolean().optional(),
      shareNotesWithAI: z.boolean().optional(),
    })
    .optional(),
  pomodoroSettings: z
    .object({
      workMinutes: z.number().int().min(5).max(120).optional(),
      shortBreakMinutes: z.number().int().min(1).max(30).optional(),
      longBreakMinutes: z.number().int().min(5).max(60).optional(),
      sessionsBeforeLongBreak: z.number().int().min(2).max(8).optional(),
    })
    .optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required to confirm account deletion'),
  confirmationText: z.literal('DELETE MY ACCOUNT', {
    errorMap: () => ({ message: 'Type DELETE MY ACCOUNT to confirm' }),
  }),
});

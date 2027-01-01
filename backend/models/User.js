import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const DEFAULT_DEVELOPMENT_CATEGORIES = [
  'Career and Technical Development',
  'Fitness and Health',
  'Education and Projects',
  'Communication and Personality',
  'Personal Development',
  'Family and Relationships',
  'Financial Development',
];

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    displayName: { type: String, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    timezone: { type: String, default: 'UTC' },
    theme: { type: String, enum: ['dark', 'light'], default: 'light' },
    dailyAvailableHours: { type: Number, default: 8, min: 1, max: 20 },
    weekStartsOn: { type: String, enum: ['monday', 'sunday'], default: 'monday' },
    categories: {
      type: [String],
      default: () => [...DEFAULT_DEVELOPMENT_CATEGORIES],
    },
    personalGoalsSummary: { type: [String], default: [] },
    onboardingCompleted: { type: Boolean, default: false },
    xp: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1 },
    personalBests: {
      mostTasksInOneDay: { type: Number, default: 0 },
      longestHabitStreak: { type: Number, default: 0 },
      mostFocusMinutesInWeek: { type: Number, default: 0 },
      bestMonthlyConsistency: { type: Number, default: 0 },
    },
    aiSettings: {
      enabled: { type: Boolean, default: true },
      model: { type: String, default: 'gemini-3.5-flash-lite' },
      shareJournalsWithAI: { type: Boolean, default: false },
      shareNotesWithAI: { type: Boolean, default: false },
    },
    pomodoroSettings: {
      workMinutes: { type: Number, default: 25, min: 5, max: 120 },
      shortBreakMinutes: { type: Number, default: 5, min: 1, max: 30 },
      longBreakMinutes: { type: Number, default: 15, min: 5, max: 60 },
      sessionsBeforeLongBreak: { type: Number, default: 4, min: 2, max: 8 },
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plain, salt);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    fullName: this.fullName,
    displayName: this.displayName || this.fullName.split(' ')[0],
    email: this.email,
    timezone: this.timezone,
    theme: this.theme,
    dailyAvailableHours: this.dailyAvailableHours,
    weekStartsOn: this.weekStartsOn,
    categories: this.categories,
    personalGoalsSummary: this.personalGoalsSummary,
    onboardingCompleted: this.onboardingCompleted,
    xp: this.xp,
    level: this.level,
    personalBests: this.personalBests,
    aiSettings: this.aiSettings,
    pomodoroSettings: this.pomodoroSettings,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);

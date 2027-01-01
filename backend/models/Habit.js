import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    category: { type: String, trim: true, default: 'Personal Development' },
    frequency: { type: String, enum: ['daily', 'weekly', 'weekdays', 'custom'], default: 'daily' },
    customDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    target: { type: Number, default: 1, min: 1 },
    targetUnit: { type: String, trim: true, default: 'times' },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, default: '' },
    icon: { type: String, default: 'CheckCircle2' },
    color: { type: String, default: '#7c6cf0' },
    status: { type: String, enum: ['active', 'paused', 'archived'], default: 'active', index: true },
    goal: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', default: null },
    currentStreak: { type: Number, default: 0, min: 0 },
    longestStreak: { type: Number, default: 0, min: 0 },
    totalCompletions: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, status: 1 });

export default mongoose.model('Habit', habitSchema);

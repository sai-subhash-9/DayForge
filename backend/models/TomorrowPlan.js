import mongoose from 'mongoose';

const tomorrowPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true },
    dailyIntention: { type: String, default: '', maxlength: 500 },
    notes: { type: String, default: '', maxlength: 3000 },
    topThreeTaskIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    selectedHabitIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Habit' }],
    estimatedTotalMinutes: { type: Number, default: 0 },
    availableMinutes: { type: Number, default: 480 },
  },
  { timestamps: true }
);

tomorrowPlanSchema.index({ user: 1, dateKey: 1 }, { unique: true });

export default mongoose.model('TomorrowPlan', tomorrowPlanSchema);

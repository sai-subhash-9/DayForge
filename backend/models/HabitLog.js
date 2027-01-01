import mongoose from 'mongoose';

const habitLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true, index: true },
    dateKey: { type: String, required: true }, // YYYY-MM-DD
    completed: { type: Boolean, default: true },
    value: { type: Number, default: 1, min: 0 },
    notes: { type: String, default: '', maxlength: 500 },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

habitLogSchema.index({ user: 1, habit: 1, dateKey: 1 }, { unique: true });
habitLogSchema.index({ user: 1, dateKey: 1 });

export default mongoose.model('HabitLog', habitLogSchema);

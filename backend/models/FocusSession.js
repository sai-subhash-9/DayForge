import mongoose from 'mongoose';

const focusSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    mode: { type: String, enum: ['pomodoro', 'custom'], default: 'pomodoro' },
    sessionType: { type: String, enum: ['work', 'short_break', 'long_break'], default: 'work' },
    plannedMinutes: { type: Number, required: true, min: 1, max: 240 },
    actualMinutes: { type: Number, required: true, min: 1, max: 240 },
    dateKey: { type: String, required: true, index: true },
    startedAt: { type: Date, required: true },
    completedAt: { type: Date, required: true },
    notes: { type: String, default: '', maxlength: 1000 },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

focusSessionSchema.index({ user: 1, dateKey: 1 });

export default mongoose.model('FocusSession', focusSessionSchema);

import mongoose from 'mongoose';

const subtaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const recurrenceSchema = new mongoose.Schema(
  {
    frequency: { type: String, enum: ['daily', 'weekly', 'weekdays', 'monthly', 'custom'] },
    interval: { type: Number, default: 1, min: 1, max: 365 },
    weekdays: [{ type: Number, min: 0, max: 6 }],
    dayOfMonth: { type: Number, min: 1, max: 31 },
    endDate: { type: String }, // YYYY-MM-DD
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    category: { type: String, trim: true, default: 'Personal' },
    priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'medium' },
    estimatedDuration: { type: Number, default: 30, min: 0, max: 1440 }, // minutes
    actualDuration: { type: Number, default: 0, min: 0, max: 1440 },
    scheduledDate: { type: String, index: true }, // YYYY-MM-DD
    scheduledTime: { type: String, default: '' }, // HH:mm
    deadline: { type: String, default: '' }, // YYYY-MM-DD
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'skipped', 'rescheduled'],
      default: 'pending',
      index: true,
    },
    isTopThree: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    notes: { type: String, default: '', maxlength: 4000 },
    tags: { type: [String], default: [] },
    subtasks: { type: [subtaskSchema], default: [] },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    goal: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', default: null, index: true },
    isRecurring: { type: Boolean, default: false },
    recurrence: { type: recurrenceSchema, default: undefined },
    recurrenceParentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null, index: true },
    occurrenceKey: { type: String, default: undefined }, // `${parentId}:${dateKey}`
    completedAt: { type: Date, default: null },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, scheduledDate: 1, status: 1 });
taskSchema.index({ user: 1, occurrenceKey: 1 }, { unique: true, sparse: true });
taskSchema.index({ user: 1, title: 'text', description: 'text', notes: 'text' });

export default mongoose.model('Task', taskSchema);

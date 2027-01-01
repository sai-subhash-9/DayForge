import mongoose from 'mongoose';

const projectMilestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    dueDate: { type: String, default: '' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    xpAwarded: { type: Boolean, default: false },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    category: { type: String, trim: true, default: 'Education and Projects' },
    startDate: { type: String, default: '' },
    deadline: { type: String, default: '' },
    priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'medium' },
    status: {
      type: String,
      enum: ['planning', 'active', 'on_hold', 'completed', 'archived'],
      default: 'active',
      index: true,
    },
    goal: { type: mongoose.Schema.Types.ObjectId, ref: 'Goal', default: null },
    milestones: { type: [projectMilestoneSchema], default: [] },
    notes: { type: String, default: '', maxlength: 4000 },
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);

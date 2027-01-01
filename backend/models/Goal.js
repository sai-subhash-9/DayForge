import mongoose from 'mongoose';

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    targetDate: { type: String, default: '' },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    xpAwarded: { type: Boolean, default: false },
  },
  { _id: true }
);

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    type: { type: String, enum: ['short-term', 'medium-term', 'long-term'], default: 'medium-term' },
    category: { type: String, trim: true, default: 'Personal Development' },
    startDate: { type: String, required: true },
    targetDate: { type: String, required: true },
    progressMode: { type: String, enum: ['manual', 'milestone'], default: 'milestone' },
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
    milestones: { type: [milestoneSchema], default: [] },
    status: { type: String, enum: ['active', 'completed', 'paused', 'abandoned'], default: 'active', index: true },
    notes: { type: String, default: '', maxlength: 4000 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

goalSchema.pre('save', function recalcProgress(next) {
  if (this.progressMode === 'milestone' && this.milestones.length > 0) {
    const done = this.milestones.filter((m) => m.completed).length;
    this.progressPercentage = Math.round((done / this.milestones.length) * 100);
  }
  if (this.progressPercentage === 100 && this.status === 'active') {
    this.status = 'completed';
    this.completedAt = this.completedAt || new Date();
  }
  next();
});

export default mongoose.model('Goal', goalSchema);

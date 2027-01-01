import mongoose from 'mongoose';

const aiUsageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    feature: {
      type: String,
      enum: ['validate', 'chat', 'daily_insight', 'weekly_review', 'monthly_review', 'tomorrow_plan', 'task_preview'],
      required: true,
    },
    model: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 0 },
    cached: { type: Boolean, default: false },
    status: { type: String, enum: ['success', 'error'], default: 'success' },
    errorCode: { type: String, default: '' },
  },
  { timestamps: true }
);

aiUsageSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('AIUsage', aiUsageSchema);

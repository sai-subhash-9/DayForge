import mongoose from 'mongoose';

const weeklyReviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weekStartKey: { type: String, required: true },
    weekEndKey: { type: String, required: true },
    metricsSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    wentWell: { type: String, default: '', maxlength: 2000 },
    wentWrong: { type: String, default: '', maxlength: 2000 },
    learned: { type: String, default: '', maxlength: 2000 },
    stopDoing: { type: String, default: '', maxlength: 1500 },
    continueDoing: { type: String, default: '', maxlength: 1500 },
    nextWeekPriorities: { type: [String], default: [] },
    aiAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

weeklyReviewSchema.index({ user: 1, weekStartKey: 1 }, { unique: true });

export default mongoose.model('WeeklyReview', weeklyReviewSchema);

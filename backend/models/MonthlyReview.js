import mongoose from 'mongoose';

const monthlyReviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    monthKey: { type: String, required: true }, // YYYY-MM
    metricsSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    overallPerformance: { type: String, default: '', maxlength: 2000 },
    majorAchievements: { type: String, default: '', maxlength: 2000 },
    missedGoals: { type: String, default: '', maxlength: 2000 },
    personalDevelopment: { type: String, default: '', maxlength: 2000 },
    productivityTrends: { type: String, default: '', maxlength: 2000 },
    categoryAnalysis: { type: String, default: '', maxlength: 2000 },
    nextMonthObjectives: { type: [String], default: [] },
    aiAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

monthlyReviewSchema.index({ user: 1, monthKey: 1 }, { unique: true });

export default mongoose.model('MonthlyReview', monthlyReviewSchema);

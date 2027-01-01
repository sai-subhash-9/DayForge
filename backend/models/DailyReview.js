import mongoose from 'mongoose';

const dailyReviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true },
    snapshot: {
      tasksCompleted: { type: Number, default: 0 },
      tasksUnfinished: { type: Number, default: 0 },
      habitsCompleted: { type: Number, default: 0 },
      focusMinutes: { type: Number, default: 0 },
    },
    biggestAchievement: { type: String, default: '', maxlength: 1000 },
    biggestMistake: { type: String, default: '', maxlength: 1000 },
    lessonLearned: { type: String, default: '', maxlength: 1500 },
    tomorrowTopThree: { type: [String], default: [] },
    dailyIntention: { type: String, default: '', maxlength: 500 },
    notes: { type: String, default: '', maxlength: 3000 },
    xpAwarded: { type: Boolean, default: false },
  },
  { timestamps: true }
);

dailyReviewSchema.index({ user: 1, dateKey: 1 }, { unique: true });

export default mongoose.model('DailyReview', dailyReviewSchema);

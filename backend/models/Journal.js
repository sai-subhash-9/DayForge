import mongoose from 'mongoose';

const journalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    dateKey: { type: String, required: true },
    title: { type: String, default: '', maxlength: 180 },
    mood: { type: Number, min: 1, max: 5, default: 3 },
    energyLevel: { type: Number, min: 1, max: 5, default: 3 },
    productivityRating: { type: Number, min: 1, max: 5, default: 3 },
    biggestAchievement: { type: String, default: '', maxlength: 1000 },
    highlights: { type: [String], default: [] },
    isMilestone: { type: Boolean, default: false },
    biggestChallenge: { type: String, default: '', maxlength: 1000 },
    lessonsLearned: { type: String, default: '', maxlength: 1500 },
    distractions: { type: String, default: '', maxlength: 1000 },
    tomorrowImprovements: { type: String, default: '', maxlength: 1000 },
    freeFormNotes: { type: String, default: '', maxlength: 10000 },
    tags: { type: [String], default: [] },
  },
  { timestamps: true }
);

journalSchema.index({ user: 1, dateKey: 1 }, { unique: true });

export default mongoose.model('Journal', journalSchema);

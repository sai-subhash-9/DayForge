import mongoose from 'mongoose';

const aiHistoryItemSchema = new mongoose.Schema(
  {
    instruction: { type: String, required: true, maxlength: 1000 },
    provider: { type: String, default: 'local' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    category: { type: String, required: true, trim: true, default: 'General', maxlength: 60, index: true },
    tags: { type: [String], default: [] },
    rawSource: { type: String, default: '', maxlength: 50000 },
    content: { type: String, required: true, default: '', maxlength: 100000 },
    summary: { type: String, default: '', maxlength: 1000 },
    style: {
      type: String,
      enum: ['structured', 'cheatsheet', 'code-first', 'flashcards', 'manual'],
      default: 'structured',
    },
    isPinned: { type: Boolean, default: false },
    isFavorite: { type: Boolean, default: false },
    aiProviderUsed: { type: String, default: 'manual' },
    aiHistory: { type: [aiHistoryItemSchema], default: [] },
  },
  { timestamps: true }
);

noteSchema.index({ user: 1, category: 1, updatedAt: -1 });
noteSchema.index({ user: 1, isPinned: -1, updatedAt: -1 });

export default mongoose.model('Note', noteSchema);

import mongoose from 'mongoose';

const timeCapsuleSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 5000 },
    unlockDate: { type: String, required: true }, // YYYY-MM-DD
    openedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('TimeCapsule', timeCapsuleSchema);

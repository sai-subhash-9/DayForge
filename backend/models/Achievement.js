import mongoose from 'mongoose';

const achievementSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, default: 'Award' },
    category: { type: String, default: 'Milestone' },
    xpReward: { type: Number, default: 25 },
  },
  { timestamps: true }
);

export default mongoose.model('Achievement', achievementSchema);

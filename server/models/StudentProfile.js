import mongoose from 'mongoose';

const StudentProfileSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true, index: true },
    avatar: { type: String, default: '🐝' },
    coins: { type: Number, default: 100 },
    xp: { type: Number, default: 0 },
    streakDays: { type: Number, default: 1 },
    unlockedAvatars: [{ type: String }],
  },
  { timestamps: true }
);

export const StudentProfile =
  mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema);

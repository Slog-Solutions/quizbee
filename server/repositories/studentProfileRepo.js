import { StudentProfile } from '../models/StudentProfile.js';

export const studentProfileRepo = {
  async findByUserId(userId) {
    if (!userId) return null;
    return StudentProfile.findOne({ userId }, '-__v').lean();
  },

  async upsertForUser(userId, updates) {
    return StudentProfile.findOneAndUpdate(
      { userId },
      {
        $set: updates,
        $setOnInsert: { id: `sp_${userId}`, userId },
      },
      { upsert: true, returnDocument: 'after', lean: true }
    );
  },

  async awardProgress(userId, { xpDelta = 0, coinsDelta = 0 } = {}) {
    if (!userId) return null;
    const safeXp = Math.max(0, Math.min(2000, Math.round(Number(xpDelta) || 0)));
    const safeCoins = Math.max(0, Math.min(500, Math.round(Number(coinsDelta) || 0)));
    if (safeXp === 0 && safeCoins === 0) return this.findByUserId(userId);

    // Ensure profile exists with default initial balance before atomic increment
    await StudentProfile.findOneAndUpdate(
      { userId },
      { $setOnInsert: { id: `sp_${userId}`, userId, avatar: '🐝', coins: 100, xp: 0, streakDays: 1 } },
      { upsert: true, returnDocument: 'after' }
    );

    return StudentProfile.findOneAndUpdate(
      { userId },
      { $inc: { xp: safeXp, coins: safeCoins } },
      { returnDocument: 'after', lean: true }
    );
  },
};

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
};

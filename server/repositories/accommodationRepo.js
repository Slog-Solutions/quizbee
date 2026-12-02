import { AccommodationProfile } from '../models/AccommodationProfile.js';

export const accommodationRepo = {
  async findByUserId(userId) {
    if (!userId) return null;
    return AccommodationProfile.findOne({ userId }, '-__v').lean();
  },

  async upsertForUser(userId, updates) {
    return AccommodationProfile.findOneAndUpdate(
      { userId },
      {
        $set: updates,
        $setOnInsert: { id: `acc_${userId}`, userId },
      },
      { upsert: true, returnDocument: 'after', lean: true }
    );
  },
};

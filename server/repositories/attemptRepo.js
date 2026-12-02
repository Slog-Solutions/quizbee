import { Attempt } from '../models/Attempt.js';

export const attemptRepo = {
  async create(data) {
    const doc = await Attempt.create(data);
    return doc.toObject();
  },

  async findBySession(sessionId) {
    return Attempt.find({ sessionId }, '-__v').lean();
  },

  async findByUser(userIdOrEmail) {
    return Attempt.find(
      { $or: [{ userId: userIdOrEmail }, { email: userIdOrEmail }] },
      '-__v'
    )
      .sort({ createdAt: -1 })
      .lean();
  },
};

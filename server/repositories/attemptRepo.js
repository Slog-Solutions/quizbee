import { Attempt } from '../models/Attempt.js';

export const attemptRepo = {
  async findAll(filter = {}) {
    return Attempt.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    if (!id) return null;
    return Attempt.findOne({ id }, '-__v').lean();
  },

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

  async updateById(id, updates) {
    return Attempt.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', lean: true }
    );
  },
};

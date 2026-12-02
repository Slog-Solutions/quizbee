import { Report } from '../models/Report.js';

export const reportRepo = {
  async findAll(filter = {}) {
    return Report.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findByIdOrSessionId(idOrSessionId) {
    return Report.findOne(
      { $or: [{ id: idOrSessionId }, { sessionId: idOrSessionId }] },
      '-__v'
    ).lean();
  },

  async create(data) {
    const doc = await Report.create(data);
    return doc.toObject();
  },
};

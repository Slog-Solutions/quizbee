import { DemoRequest } from '../models/DemoRequest.js';

export const demoRequestRepo = {
  async findAll(filter = {}) {
    return DemoRequest.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async create(data) {
    const doc = await DemoRequest.create(data);
    return doc.toObject();
  },

  async updateStatus(id, status) {
    return DemoRequest.findOneAndUpdate(
      { id },
      { $set: { status } },
      { returnDocument: 'after', lean: true }
    );
  },
};

import { Course } from '../models/Course.js';

export const courseRepo = {
  async findAll(filter = {}) {
    return Course.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    return Course.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Course.create(data);
    return doc.toObject();
  },

  async updateById(id, updates) {
    return Course.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after', lean: true });
  },
};

import { Assignment } from '../models/Assignment.js';

export const assignmentRepo = {
  async findAll(filter = {}) {
    return Assignment.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    return Assignment.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Assignment.create(data);
    return doc.toObject();
  },

  async createMany(items) {
    const docs = await Assignment.insertMany(items);
    return docs.map((d) => d.toObject());
  },

  async updateById(id, updates) {
    return Assignment.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after', lean: true });
  },

  async deleteById(id) {
    return Assignment.findOneAndDelete({ id }, { lean: true });
  },
};

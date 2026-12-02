import { Resource } from '../models/Resource.js';

export const resourceRepo = {
  async findAll(filter = {}) {
    return Resource.find(filter, '-__v').sort({ updatedAt: -1, createdAt: -1 }).lean();
  },

  async findById(id) {
    return Resource.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Resource.create(data);
    return doc.toObject();
  },

  async updateById(id, updates) {
    return Resource.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after', lean: true });
  },

  async deleteById(id) {
    return Resource.findOneAndDelete({ id }).lean();
  },
};

import { Organization } from '../models/Organization.js';

export const organizationRepo = {
  async findAll(filter = {}) {
    return Organization.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    if (!id) return null;
    return Organization.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Organization.create(data);
    return doc.toObject();
  },

  async updateById(id, updates) {
    return Organization.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', lean: true }
    );
  },
};

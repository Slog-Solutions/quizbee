import { Collection } from '../models/Collection.js';

export const collectionRepo = {
  async findAll(filter = {}) {
    return Collection.find(filter, '-__v').sort({ updatedAt: -1 }).lean();
  },

  async findById(id) {
    if (!id) return null;
    return Collection.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Collection.create(data);
    return doc.toObject();
  },

  async updateById(id, updates) {
    return Collection.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', lean: true }
    );
  },

  async deleteById(id) {
    return Collection.findOneAndDelete({ id }, { lean: true });
  },
};

import { Group } from '../models/Group.js';

export const groupRepo = {
  async findAll(filter = {}) {
    return Group.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    return Group.findOne({ id }, '-__v').lean();
  },

  async create(data) {
    const doc = await Group.create(data);
    return doc.toObject();
  },

  async addMembers(id, newMembers) {
    const group = await Group.findOne({ id });
    if (!group) return null;
    group.members.unshift(...newMembers);
    group.memberCount = group.members.length;
    await group.save();
    return group.toObject();
  },
};

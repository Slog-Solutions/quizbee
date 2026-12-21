import { Class } from '../models/Class.js';

export const classRepo = {
  async findAll(filter = {}) {
    return Class.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    if (!id) return null;
    return Class.findOne({ id }, '-__v').lean();
  },

  async findByJoinCode(joinCode) {
    const clean = String(joinCode || '').trim().toUpperCase();
    if (!clean) return null;
    return Class.findOne({ joinCode: clean, archived: { $ne: true } }, '-__v').lean();
  },

  async create(data) {
    const doc = await Class.create(data);
    return doc.toObject();
  },

  async updateById(id, updates) {
    return Class.findOneAndUpdate({ id }, { $set: updates }, { returnDocument: 'after', lean: true });
  },

  async addStudentToRoster(classId, entry) {
    await Class.updateOne({ id: classId }, { $pull: { roster: { userId: entry.userId } } });
    return Class.findOneAndUpdate(
      { id: classId },
      { $push: { roster: entry } },
      { returnDocument: 'after', lean: true }
    );
  },

  async removeStudentFromRoster(classId, userId) {
    return Class.findOneAndUpdate(
      { id: classId },
      { $pull: { roster: { userId } } },
      { returnDocument: 'after', lean: true }
    );
  },
};

import { User } from '../models/User.js';

export const userRepo = {
  async findAllSafe(filter = {}) {
    return User.find(filter, '-password -passwordHash -__v').sort({ createdAt: -1 }).lean();
  },

  async findByIdentifier(identifier) {
    const idClean = String(identifier || '').trim().toLowerCase();
    if (!idClean) return null;
    return User.findOne({
      $or: [
        { email: idClean },
        { alternateEmail: idClean },
        { loginId: idClean },
        { username: idClean },
        { id: idClean },
      ],
    });
  },

  async findByUsername(username) {
    const clean = String(username || '').trim().toLowerCase();
    if (!clean) return null;
    return User.findOne({ username: clean }).lean();
  },

  async findById(id) {
    return User.findOne({ id }).lean();
  },

  async findByIdSafe(id) {
    return User.findOne({ id }, '-password -passwordHash -__v').lean();
  },

  async create(userData) {
    const doc = new User(userData);
    await doc.save();
    return User.findOne({ id: doc.id }, '-password -passwordHash -__v').lean();
  },

  async updateRole(id, role) {
    return User.findOneAndUpdate(
      { id },
      { $set: { role } },
      { returnDocument: 'after', projection: '-password -passwordHash -__v' }
    ).lean();
  },

  async updateById(id, updates) {
    return User.findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after', projection: '-password -passwordHash -__v' }
    ).lean();
  },
};

import { Organization } from '../models/Organization.js';

export const organizationRepo = {
  async findAll(filter = {}) {
    return Organization.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findById(id) {
    if (!id) return null;
    return Organization.findOne({ id }, '-__v').lean();
  },

  async findChildSchools(districtId) {
    if (!districtId) return [];
    return Organization.find({ parentOrgId: districtId, type: 'school' }, '-__v').lean();
  },

  async searchSchools(q = '') {
    const filter = { type: 'school' };
    const clean = String(q || '').trim();
    if (clean) {
      const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escaped, $options: 'i' };
    }
    return Organization.find(filter, '-__v').sort({ name: 1 }).limit(25).lean();
  },

  async create(data) {
    const doc = await Organization.create(data);
    return doc.toObject();
  },
};

import { UploadAsset } from '../models/UploadAsset.js';

export const uploadRepo = {
  async findByFilename(filename) {
    if (!filename) return null;
    return UploadAsset.findOne({ filename }, '-__v').lean();
  },

  async create(data) {
    const doc = await UploadAsset.create(data);
    return doc.toObject();
  },

  async countRecentByOwner(ownerId, sinceDate) {
    return UploadAsset.countDocuments({
      ownerId,
      createdAt: { $gte: sinceDate },
    });
  },

  async deleteByFilename(filename) {
    return UploadAsset.findOneAndDelete({ filename }, { lean: true });
  },
};

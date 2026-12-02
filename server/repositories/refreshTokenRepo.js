import { RefreshToken } from '../models/RefreshToken.js';

export const refreshTokenRepo = {
  async create({ tokenHash, userId, familyId, expiresAt }) {
    const doc = await RefreshToken.create({
      tokenHash,
      userId,
      familyId,
      expiresAt,
      revokedAt: null,
      replacedByTokenHash: null,
    });
    return doc.toObject();
  },

  async findByTokenHash(tokenHash) {
    return RefreshToken.findOne({ tokenHash }).lean();
  },

  async markRotated(tokenHash, replacedByTokenHash) {
    return RefreshToken.findOneAndUpdate(
      { tokenHash },
      { $set: { revokedAt: new Date(), replacedByTokenHash } },
      { returnDocument: 'after' }
    ).lean();
  },

  async revokeFamily(familyId) {
    return RefreshToken.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  },

  async revokeAllForUser(userId) {
    return RefreshToken.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  },
};

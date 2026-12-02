import { Invite } from '../models/Invite.js';

export const inviteRepo = {
  async findAll(filter = {}) {
    return Invite.find(filter, '-tokenHash -__v').sort({ createdAt: -1 }).lean();
  },

  async findByTokenHash(tokenHash) {
    if (!tokenHash) return null;
    return Invite.findOne({ tokenHash }, '-__v').lean();
  },

  async create(data) {
    const doc = await Invite.create(data);
    return doc.toObject();
  },

  async claimPendingByTokenHash(tokenHash) {
    if (!tokenHash) return null;
    const now = new Date();
    return Invite.findOneAndUpdate(
      {
        tokenHash,
        status: 'pending',
        $or: [{ expiresAt: { $gt: now } }, { expiresAt: null }, { expiresAt: { $exists: false } }],
      },
      { $set: { status: 'accepted', acceptedAt: now } },
      { returnDocument: 'before', lean: true }
    );
  },

  async restorePendingById(id) {
    if (!id) return null;
    return Invite.findOneAndUpdate(
      { id, status: 'accepted' },
      { $set: { status: 'pending' }, $unset: { acceptedAt: 1 } },
      { returnDocument: 'after', lean: true }
    );
  },

  async markAccepted(id) {
    return Invite.findOneAndUpdate(
      { id },
      { $set: { status: 'accepted', acceptedAt: new Date() } },
      { returnDocument: 'after', lean: true }
    );
  },

  async revokeById(id) {
    return Invite.findOneAndUpdate(
      { id },
      { $set: { status: 'revoked' } },
      { returnDocument: 'after', lean: true }
    );
  },
};

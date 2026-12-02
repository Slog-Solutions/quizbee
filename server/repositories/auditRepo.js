import crypto from 'crypto';
import { AuditEvent } from '../models/AuditEvent.js';

export const auditRepo = {
  async record({
    event,
    details,
    actor = 'anonymous',
    actorRole = 'unknown',
    status = 'success',
    ip = 'unknown',
  }) {
    const doc = await AuditEvent.create({
      id: `aud_${crypto.randomBytes(5).toString('hex')}`,
      event,
      details,
      actor,
      actorRole,
      status,
      ip,
      timestamp: new Date().toISOString(),
    });
    return doc.toObject();
  },

  async findRecent(limit = 100) {
    return AuditEvent.find({}, '-__v').sort({ createdAt: -1 }).limit(limit).lean();
  },
};

import mongoose from 'mongoose';

const AuditEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    event: { type: String, required: true },
    details: { type: String, required: true },
    actor: { type: String, default: 'anonymous' },
    actorRole: { type: String, default: 'unknown' },
    status: { type: String, enum: ['success', 'warning', 'error'], default: 'success' },
    ip: { type: String, default: 'unknown' },
    timestamp: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export const AuditEvent =
  mongoose.models.AuditEvent || mongoose.model('AuditEvent', AuditEventSchema);

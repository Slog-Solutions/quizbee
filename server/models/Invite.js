import mongoose from 'mongoose';

const InviteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: '' },
    role: {
      type: String,
      enum: ['admin', 'trainer', 'manager', 'learner', 'teacher', 'student', 'school_admin', 'district_admin'],
      required: true,
    },
    orgId: { type: String, required: true, default: 'org_acme' },
    organizationName: { type: String, default: 'Acme Technologies Inc.' },
    schoolId: { type: String, default: null },
    districtId: { type: String, default: null },
    department: { type: String, default: 'General' },
    jobTitle: { type: String, default: 'Team Member' },
    invitedById: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked', 'expired'],
      default: 'pending',
    },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const Invite = mongoose.models.Invite || mongoose.model('Invite', InviteSchema);

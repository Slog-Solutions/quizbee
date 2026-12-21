import mongoose from 'mongoose';

const InviteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    name: { type: String, default: '' },
    role: {
      type: String,
      enum: ['admin', 'teacher', 'learner'],
      required: true,
    },
    teacherRights: {
      type: mongoose.Schema.Types.Mixed,
      default: undefined,
    },
    orgId: { type: String, required: true, default: 'org_campus' },
    organizationName: { type: String, default: 'Oakridge College & High School' },
    department: { type: String, default: 'General Studies' },
    jobTitle: { type: String, default: 'Faculty / Student' },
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

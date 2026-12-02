import mongoose from 'mongoose';

const GroupMemberSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  role: { type: String, default: 'Team Member' },
  joinedAt: { type: String },
});

const GroupSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    code: { type: String, required: true },
    department: { type: String, required: true },
    description: { type: String, default: '' },
    color: { type: String, default: '#FF319F' },
    orgId: { type: String, default: 'org_acme', index: true },
    memberCount: { type: Number, default: 0 },
    members: [GroupMemberSchema],
  },
  { timestamps: true }
);

export const Group = mongoose.models.Group || mongoose.model('Group', GroupSchema);


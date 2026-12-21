import mongoose from 'mongoose';

const RosterEntrySchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    username: { type: String },
    email: { type: String },
    joinedAt: { type: String },
  },
  { _id: false }
);

const ClassSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    subject: { type: String, default: 'General' },
    gradeLevel: { type: String, default: '9-12' },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    coTeacherIds: [{ type: String }],
    orgId: { type: String, default: 'org_campus', index: true },
    joinCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    color: { type: String, default: '#FF319F' },
    roster: [RosterEntrySchema],
    source: {
      type: String,
      enum: ['manual', 'csv'],
      default: 'manual',
    },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Class = mongoose.models.Class || mongoose.model('Class', ClassSchema);

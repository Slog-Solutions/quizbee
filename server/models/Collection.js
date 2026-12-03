import mongoose from 'mongoose';

const CollectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    ownerId: { type: String, required: true, index: true },
    ownerName: { type: String, required: true },
    orgId: { type: String, default: 'org_acme', index: true },
    organizationId: { type: String, default: 'org_acme' },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    visibility: {
      type: String,
      enum: ['private', 'school', 'district', 'org', 'public'],
      default: 'private',
    },
    resourceIds: [{ type: String }],
    color: { type: String, default: '#FF319F' },
  },
  { timestamps: true }
);

export const Collection =
  mongoose.models.Collection || mongoose.model('Collection', CollectionSchema);

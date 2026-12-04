import mongoose from 'mongoose';

const UploadAssetSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, default: '' },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    ownerId: { type: String, required: true, index: true },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    scopeType: { type: String, enum: ['resource', 'submission', 'private'], default: 'resource' },
  },
  { timestamps: true }
);

export const UploadAsset =
  mongoose.models.UploadAsset || mongoose.model('UploadAsset', UploadAssetSchema);

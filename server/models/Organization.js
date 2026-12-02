import mongoose from 'mongoose';

const OrganizationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['business', 'school', 'district'],
      default: 'business',
      required: true,
    },
    parentOrgId: { type: String, default: null, index: true },
    plan: {
      type: String,
      enum: ['free', 'pro', 'school', 'district', 'enterprise'],
      default: 'free',
    },
    domain: { type: String, trim: true, lowercase: true },
    city: { type: String },
    state: { type: String },
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const Organization =
  mongoose.models.Organization || mongoose.model('Organization', OrganizationSchema);

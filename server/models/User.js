import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    avatar: { type: String, default: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
    role: { type: String, enum: ['admin', 'trainer', 'manager', 'learner'], default: 'trainer' },
    organizationId: { type: String, default: 'org_acme' },
    organizationName: { type: String, default: 'Acme Technologies Inc.' },
    department: { type: String, default: 'Sales Enablement' },
    jobTitle: { type: String, default: 'Senior Training Manager' },
  },
  { timestamps: true }
);

export const User = mongoose.models.User || mongoose.model('User', UserSchema);

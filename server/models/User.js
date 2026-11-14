import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    avatar: { type: String, default: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
    role: {
      type: String,
      enum: ['admin', 'trainer', 'manager', 'learner'],
      default: 'learner',
      required: true,
    },
    organizationId: { type: String, default: 'org_acme' },
    organizationName: { type: String, default: 'Acme Technologies Inc.' },
    department: { type: String, default: 'People & L&D' },
    jobTitle: { type: String, default: 'Team Member' },
  },
  { timestamps: true }
);

// Pre-save hook: Hash password if modified
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Instance method to check password
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.models.User || mongoose.model('User', UserSchema);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    loginId: { type: String, trim: true, lowercase: true },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    alternateEmail: { type: String, lowercase: true, trim: true },
    password: { type: String },
    passwordHash: { type: String },
    avatar: { type: String, default: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150' },
    role: {
      type: String,
      enum: ['admin', 'trainer', 'manager', 'learner', 'teacher', 'student', 'school_admin', 'district_admin'],
      default: 'learner',
      required: true,
    },
    organizationId: { type: String, default: 'org_acme' },
    organizationName: { type: String, default: 'Acme Technologies Inc.' },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolIds: [{ type: String }],
    districtId: { type: String, index: true },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'microsoft', 'clever', 'classlink'],
      default: 'local',
    },
    gradeLevel: { type: String },
    isMinor: { type: Boolean, default: false },
    department: { type: String, default: 'People & L&D' },
    jobTitle: { type: String, default: 'Team Member' },
    status: { type: String, enum: ['Active', 'Pending Invite', 'Suspended'], default: 'Active' },
  },
  { timestamps: true }
);

// Mongoose 9 async pre-save hook: NO `next` callback parameter!
UserSchema.pre('save', async function () {
  if (!this.orgId && this.organizationId) {
    this.orgId = this.organizationId;
  } else if (this.orgId && !this.organizationId) {
    this.organizationId = this.orgId;
  }
  if (!this.email) this.email = undefined;
  if (!this.username) this.username = undefined;

  if (this.isModified('password') && this.password && !this.password.startsWith('$2')) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(this.password, salt);
    this.passwordHash = hashed;
    this.password = undefined;
  }
});

UserSchema.methods.comparePassword = async function (candidatePassword) {
  const hash = this.passwordHash || this.password;
  if (!hash) return false;
  return bcrypt.compare(candidatePassword, hash);
};

export const User = mongoose.models.User || mongoose.model('User', UserSchema);

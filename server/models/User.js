import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const TeacherRightsSchema = new mongoose.Schema(
  {
    canCreateQuizzes: { type: Boolean, default: true },
    canEditQuizzes: { type: Boolean, default: true },
    canManageCourses: { type: Boolean, default: true },
    canManageClasses: { type: Boolean, default: true },
    canAssignWork: { type: Boolean, default: true },
    canHostLiveSessions: { type: Boolean, default: true },
    canUseAiStudio: { type: Boolean, default: true },
    canViewReports: { type: Boolean, default: true },
  },
  { _id: false }
);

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
      enum: ['admin', 'teacher', 'learner'],
      default: 'learner',
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'active', 'suspended'],
      default: 'active',
    },
    teacherRights: {
      type: TeacherRightsSchema,
      default: () => ({
        canCreateQuizzes: true,
        canEditQuizzes: true,
        canManageCourses: true,
        canManageClasses: true,
        canAssignWork: true,
        canHostLiveSessions: true,
        canUseAiStudio: true,
        canViewReports: true,
      }),
    },
    organizationId: { type: String, default: 'org_campus' },
    organizationName: { type: String, default: 'Oakridge College & High School' },
    orgId: { type: String, default: 'org_campus', index: true },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'microsoft'],
      default: 'local',
    },
    gradeLevel: { type: String },
    isMinor: { type: Boolean, default: false },
    hasUsedFreePlan: { type: Boolean, default: false },
    department: { type: String, default: 'General Studies' },
    jobTitle: { type: String, default: 'Student' },
    status: { type: String, enum: ['Active', 'Pending Approval', 'Suspended'], default: 'Active' },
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

  if (this.approvalStatus === 'suspended') {
    this.status = 'Suspended';
  } else if (this.approvalStatus === 'pending') {
    this.status = 'Pending Approval';
  } else if (!this.status) {
    this.status = 'Active';
  }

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

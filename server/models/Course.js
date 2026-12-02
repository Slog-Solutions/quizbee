import mongoose from 'mongoose';

const CourseModuleSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  resourceId: { type: String, required: true },
  resourceType: { type: String, default: 'quiz' },
  order: { type: Number, required: true },
  minScoreToUnlock: { type: Number, default: 80 },
  estimatedMinutes: { type: Number, default: 15 },
});

const CourseSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    coverImage: { type: String },
    organizationId: { type: String, default: 'org_acme' },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    targetDepartments: [{ type: String }],
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    modules: [CourseModuleSchema],
  },
  { timestamps: true }
);

export const Course = mongoose.models.Course || mongoose.model('Course', CourseSchema);


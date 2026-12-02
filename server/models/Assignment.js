import mongoose from 'mongoose';

const AssignmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    resourceId: { type: String, required: true },
    resourceTitle: { type: String, required: true },
    resourceType: { type: String, default: 'quiz' },
    assignedById: { type: String, required: true },
    assignedByName: { type: String, required: true },
    department: { type: String, required: true },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    classId: { type: String, index: true },
    assigneeId: { type: String, required: true },
    assigneeName: { type: String, required: true },
    assigneeEmail: { type: String, required: true },
    dueDate: { type: String, required: true },
    mandatory: { type: Boolean, default: true },
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'overdue'], default: 'pending' },
    scorePercent: { type: Number, default: 0 },
    completedAt: { type: String },
  },
  { timestamps: true }
);

export const Assignment = mongoose.models.Assignment || mongoose.model('Assignment', AssignmentSchema);

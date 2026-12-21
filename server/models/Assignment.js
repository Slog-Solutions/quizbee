import mongoose from 'mongoose';

const AssignmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    resourceId: { type: String, required: true, index: true },
    resourceTitle: { type: String, required: true },
    resourceType: { type: String, default: 'quiz' },
    assignedById: { type: String, required: true, index: true },
    assignedByName: { type: String, required: true },
    department: { type: String, default: 'General Studies' },
    orgId: { type: String, default: 'org_campus', index: true },
    classId: { type: String, index: true },
    className: { type: String, default: '' },
    courseId: { type: String, index: true },
    assigneeId: { type: String, required: true, index: true },
    assigneeName: { type: String, required: true },
    assigneeEmail: { type: String, default: '' },
    dueDate: { type: String, required: true },
    mandatory: { type: Boolean, default: true },
    passingScorePercent: { type: Number, default: 70 },
    status: { type: String, enum: ['pending', 'in_progress', 'completed', 'overdue'], default: 'pending' },
    scorePercent: { type: Number, default: 0 },
    completedAt: { type: String },
  },
  { timestamps: true }
);

export const Assignment = mongoose.models.Assignment || mongoose.model('Assignment', AssignmentSchema);

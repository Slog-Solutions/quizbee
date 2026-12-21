import mongoose from 'mongoose';

const AttemptSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sessionId: { type: String, index: true },
    joinCode: { type: String, index: true },
    assignmentId: { type: String, index: true },
    courseId: { type: String, index: true },
    classId: { type: String, index: true },
    orgId: { type: String, default: 'org_campus', index: true },
    resourceId: { type: String, required: true, index: true },
    resourceTitle: { type: String, default: '' },
    participantId: { type: String, required: true },
    userId: { type: String, index: true },
    name: { type: String, required: true },
    email: { type: String, default: '' },
    score: { type: Number, default: 0 },
    accuracyPercent: { type: Number, default: 0 },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
    manualGrades: { type: mongoose.Schema.Types.Mixed, default: {} },
    needsManualGrading: { type: Boolean, default: false },
    gradedById: { type: String },
    gradedAt: { type: String },
    integrityEvents: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'completed' },
    completedAt: { type: String },
  },
  { timestamps: true }
);

export const Attempt = mongoose.models.Attempt || mongoose.model('Attempt', AttemptSchema);

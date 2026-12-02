import mongoose from 'mongoose';

const AttemptSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sessionId: { type: String, index: true },
    joinCode: { type: String, index: true },
    assignmentId: { type: String, index: true },
    resourceId: { type: String, required: true, index: true },
    participantId: { type: String, required: true },
    userId: { type: String },
    name: { type: String, required: true },
    email: { type: String, default: '' },
    score: { type: Number, default: 0 },
    accuracyPercent: { type: Number, default: 0 },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
    integrityEvents: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'completed' },
    completedAt: { type: String },
  },
  { timestamps: true }
);

export const Attempt = mongoose.models.Attempt || mongoose.model('Attempt', AttemptSchema);

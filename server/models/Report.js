import mongoose from 'mongoose';

const ParticipantSummarySchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  score: { type: Number, default: 0 },
  accuracyPercent: { type: Number, default: 0 },
  status: { type: String, default: 'completed' },
  completedAt: { type: String },
});

const QuestionBreakdownSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  prompt: { type: String, required: true },
  type: { type: String, default: 'multiple_choice' },
  correctPercent: { type: Number, default: 80 },
  averageTimeSeconds: { type: Number, default: 12 },
  distractorCounts: { type: mongoose.Schema.Types.Mixed, default: {} },
});

const ReportSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true },
    hostId: { type: String, index: true },
    resourceId: { type: String, required: true },
    resourceTitle: { type: String, required: true },
    resourceType: { type: String, default: 'quiz' },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    classId: { type: String, index: true },
    mode: { type: String, default: 'live_instructor' },
    selfPlay: { type: Boolean, default: false },
    totalParticipants: { type: Number, default: 0 },
    completionRate: { type: Number, default: 100 },
    averageScorePercent: { type: Number, default: 85 },
    averageResponseTimeSeconds: { type: Number, default: 14 },
    participants: [ParticipantSummarySchema],
    questionBreakdown: [QuestionBreakdownSchema],
  },
  { timestamps: true }
);

export const Report = mongoose.models.Report || mongoose.model('Report', ReportSchema);


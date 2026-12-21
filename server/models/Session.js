import mongoose from 'mongoose';

const ParticipantStateSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  avatar: { type: String, default: '🚀' },
  email: { type: String },
  joinedAt: { type: String },
  score: { type: Number, default: 0 },
  streak: { type: Number, default: 0 },
  accuracyPercent: { type: Number, default: 0 },
  currentQuestionIndex: { type: Number, default: 0 },
  answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  isFinished: { type: Boolean, default: false },
  asyncSubmitted: { type: Boolean, default: false },
  ready: { type: Boolean, default: true },
}, { minimize: false });

const SessionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    joinCode: { type: String, required: true, unique: true },
    resourceId: { type: String, required: true },
    resourceTitle: { type: String, required: true },
    resourceType: { type: String, default: 'quiz' },
    hostId: { type: String, required: true },
    hostName: { type: String, required: true },
    orgId: { type: String, default: 'org_campus', index: true },
    classId: { type: String, index: true },
    mode: {
      type: String,
      enum: ['live_participant', 'live_instructor', 'async_assignment', 'team_challenge', 'test'],
      default: 'live_instructor',
    },
    selfPlay: { type: Boolean, default: false },
    assignmentId: { type: String },
    status: { type: String, enum: ['waiting', 'in_progress', 'completed'], default: 'waiting' },
    currentQuestionIndex: { type: Number, default: 0 },
    isPaused: { type: Boolean, default: false },
    pausedAt: { type: String },
    questionStartedAt: { type: String },
    remainingSecondsOnPause: { type: Number },
    showQuestionAnswers: { type: Boolean, default: false },
    showLeaderboard: { type: Boolean, default: false },
    settings: {
      shuffleQuestions: { type: Boolean, default: false },
      shuffleOptions: { type: Boolean, default: true },
      showMemesAndSounds: { type: Boolean, default: true },
      timerMultiplier: { type: Number, default: 1 },
      passPercentRequired: { type: Number, default: 80 },
      deadline: { type: String },
    },
    participants: { type: mongoose.Schema.Types.Mixed, default: {} },
    startedAt: { type: String },
    endedAt: { type: String },
  },
  { timestamps: true, minimize: false }
);

export const Session = mongoose.models.Session || mongoose.model('Session', SessionSchema);


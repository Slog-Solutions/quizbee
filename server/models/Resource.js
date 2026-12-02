import mongoose from 'mongoose';

const OptionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
  isCorrect: { type: Boolean, default: false },
  matchTarget: { type: String },
  category: { type: String },
});

const QuestionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  type: {
    type: String,
    enum: [
      'multiple_choice',
      'multiple_select',
      'true_false',
      'short_text',
      'poll',
      'word_cloud',
      'reorder',
      'matching',
      'categorize',
      'slide',
    ],
    default: 'multiple_choice',
  },
  prompt: { type: String, required: true },
  options: [OptionSchema],
  explanation: { type: String },
  points: { type: Number, default: 100 },
  timeLimitSeconds: { type: Number, default: 30 },
  mediaUrl: { type: String },
  slideContent: { type: String },
});

const ResourceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    type: {
      type: String,
      enum: ['quiz', 'lesson', 'presentation', 'course', 'roleplay', 'interactive_video'],
      default: 'quiz',
    },
    ownerId: { type: String, required: true },
    ownerName: { type: String, required: true },
    organizationId: { type: String, default: 'org_acme' },
    orgId: { type: String, default: 'org_acme', index: true },
    schoolId: { type: String, index: true },
    districtId: { type: String, index: true },
    visibility: {
      type: String,
      enum: ['private', 'class', 'school', 'district', 'org', 'public', 'verified'],
      default: 'org',
    },
    status: { type: String, enum: ['draft', 'published'], default: 'published' },
    tags: [{ type: String }],
    coverImage: { type: String },
    estimatedMinutes: { type: Number, default: 10 },
    complianceRequired: { type: Boolean, default: false },
    passingScorePercent: { type: Number, default: 80 },
    questions: [QuestionSchema],
  },
  { timestamps: true }
);

export const Resource = mongoose.models.Resource || mongoose.model('Resource', ResourceSchema);


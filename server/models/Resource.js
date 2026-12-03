import mongoose from 'mongoose';

const OptionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
  isCorrect: { type: Boolean },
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
      'fill_blank',
      'dropdown',
      'math_response',
      'hotspot',
      'labeling',
      'drag_drop',
      'graphing',
      'open_ended',
      'draw',
      'audio_response',
      'video_response',
    ],
    default: 'multiple_choice',
  },
  prompt: { type: String, default: '' },
  options: [OptionSchema],
  explanation: { type: String },
  points: { type: Number, default: 100 },
  timeLimitSeconds: { type: Number, default: 30 },
  timeLimitSec: { type: Number },
  mediaUrl: { type: String },
  media: {
    url: { type: String },
    type: { type: String },
    alt: { type: String },
  },
  slideContent: { type: String },
  standards: [{ type: String }],
  config: { type: mongoose.Schema.Types.Mixed, default: {} },
  answerKey: { type: mongoose.Schema.Types.Mixed, default: null },
  rubric: { type: String, default: '' },
});

const ResourceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    type: {
      type: String,
      enum: [
        'quiz',
        'lesson',
        'presentation',
        'course',
        'roleplay',
        'interactive_video',
        'flashcards',
        'passage',
        'worksheet',
      ],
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
    subjects: [{ type: String }],
    grades: [{ type: String }],
    standards: [{ type: String }],
    forkedFromId: { type: String, default: null },
    coverImage: { type: String },
    estimatedMinutes: { type: Number, default: 10 },
    complianceRequired: { type: Boolean, default: false },
    passingScorePercent: { type: Number, default: 80 },
    slides: [
      {
        id: { type: String, required: true },
        title: { type: String, default: '' },
        content: { type: String, default: '' },
        mediaUrl: { type: String },
        speakerNotes: { type: String },
      },
    ],
    passages: [
      {
        id: { type: String, required: true },
        title: { type: String, default: '' },
        content: { type: String, default: '' },
        mediaUrl: { type: String },
      },
    ],
    video: {
      url: { type: String, default: '' },
      durationSeconds: { type: Number, default: 0 },
      pausePoints: [
        {
          id: { type: String, required: true },
          timeSeconds: { type: Number, default: 0 },
          questionId: { type: String, default: '' },
          title: { type: String },
        },
      ],
    },
    flashcards: [
      {
        id: { type: String, required: true },
        front: { type: String, default: '' },
        back: { type: String, default: '' },
        hint: { type: String },
        mediaUrl: { type: String },
      },
    ],
    questions: [QuestionSchema],
  },
  { timestamps: true }
);

export const Resource = mongoose.models.Resource || mongoose.model('Resource', ResourceSchema);


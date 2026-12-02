export const QUESTION_TYPES = [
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
  // Phase 3 planned auto-graded & manual types reserved in shared registry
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
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const ACTIVE_PHASE1_QUESTION_TYPES = [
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
] as const;

export const UNGRADED_QUESTION_TYPES: ReadonlySet<string> = new Set([
  'poll',
  'word_cloud',
  'slide',
]);

export const MANUAL_GRADING_TYPES: ReadonlySet<string> = new Set([
  'open_ended',
  'draw',
  'audio_response',
  'video_response',
]);

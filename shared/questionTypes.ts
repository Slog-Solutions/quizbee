import { z } from 'zod';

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

export type QuestionCategory = 'core' | 'interactive' | 'stem' | 'open' | 'content';
export type ScoringMode = 'auto' | 'manual' | 'ungraded';

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  shortLabel: string;
  category: QuestionCategory;
  scoringMode: ScoringMode;
  description: string;
  supportsReducedOptions?: boolean;
}

export const QUESTION_TYPE_META: Record<QuestionType, QuestionTypeMeta> = {
  multiple_choice: {
    type: 'multiple_choice',
    label: 'Multiple Choice',
    shortLabel: 'MCQ',
    category: 'core',
    scoringMode: 'auto',
    description: 'Single-select choice question with auto-grading and distractors.',
    supportsReducedOptions: true,
  },
  multiple_select: {
    type: 'multiple_select',
    label: 'Multiple Select',
    shortLabel: 'Multi',
    category: 'core',
    scoringMode: 'auto',
    description: 'Checkboxes with partial credit for multiple right options.',
    supportsReducedOptions: true,
  },
  true_false: {
    type: 'true_false',
    label: 'True / False',
    shortLabel: 'T/F',
    category: 'core',
    scoringMode: 'auto',
    description: 'Fast binary conceptual check.',
  },
  short_text: {
    type: 'short_text',
    label: 'Short Answer',
    shortLabel: 'Text',
    category: 'core',
    scoringMode: 'auto',
    description: 'Typed word or phrase matched against accepted answers.',
  },
  fill_blank: {
    type: 'fill_blank',
    label: 'Fill in the Blank',
    shortLabel: 'Blank',
    category: 'core',
    scoringMode: 'auto',
    description: 'Inline sentence blanks marked with [[blank]] tokens.',
  },
  dropdown: {
    type: 'dropdown',
    label: 'Drop-Down Cloze',
    shortLabel: 'Dropdown',
    category: 'core',
    scoringMode: 'auto',
    description: 'Select the right option inside one or more inline menus.',
    supportsReducedOptions: true,
  },
  poll: {
    type: 'poll',
    label: 'Live Poll',
    shortLabel: 'Poll',
    category: 'core',
    scoringMode: 'ungraded',
    description: 'Pulse check or opinion vote without right/wrong scoring.',
  },
  word_cloud: {
    type: 'word_cloud',
    label: 'Word Cloud',
    shortLabel: 'Cloud',
    category: 'open',
    scoringMode: 'ungraded',
    description: 'Collect short words or reactions rendered live.',
  },
  reorder: {
    type: 'reorder',
    label: 'Reorder Sequence',
    shortLabel: 'Order',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Sort steps, dates, or hierarchy items into the right order.',
  },
  matching: {
    type: 'matching',
    label: 'Match Pairs',
    shortLabel: 'Match',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Connect terms on the left with their corresponding definitions.',
  },
  categorize: {
    type: 'categorize',
    label: 'Categorize Buckets',
    shortLabel: 'Buckets',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Sort cards into thematic buckets or classification columns.',
  },
  drag_drop: {
    type: 'drag_drop',
    label: 'Drag & Drop Tokens',
    shortLabel: 'DnD',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Drag chips into named drop zones or sentence slots.',
  },
  hotspot: {
    type: 'hotspot',
    label: 'Image Hotspot',
    shortLabel: 'Hotspot',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Click the target region directly on a diagram or map.',
  },
  labeling: {
    type: 'labeling',
    label: 'Diagram Labeling',
    shortLabel: 'Label',
    category: 'interactive',
    scoringMode: 'auto',
    description: 'Place labels onto numbered pins across a visual diagram.',
  },
  math_response: {
    type: 'math_response',
    label: 'Math Response',
    shortLabel: 'Math',
    category: 'stem',
    scoringMode: 'auto',
    description: 'Equation input with KaTeX rendering and symbolic equivalence checking.',
  },
  graphing: {
    type: 'graphing',
    label: 'Coordinate Graphing',
    shortLabel: 'Graph',
    category: 'stem',
    scoringMode: 'auto',
    description: 'Plot points or linear functions on a coordinate plane.',
  },
  open_ended: {
    type: 'open_ended',
    label: 'Open Ended Response',
    shortLabel: 'Essay',
    category: 'open',
    scoringMode: 'manual',
    description: 'Long-form reflection or constructed response with rubric.',
  },
  draw: {
    type: 'draw',
    label: 'Sketch / Draw',
    shortLabel: 'Draw',
    category: 'open',
    scoringMode: 'manual',
    description: 'Freehand canvas drawing submitted for teacher review.',
  },
  audio_response: {
    type: 'audio_response',
    label: 'Audio Response',
    shortLabel: 'Audio',
    category: 'open',
    scoringMode: 'manual',
    description: 'Voice explanation recorded or uploaded by the participant.',
  },
  video_response: {
    type: 'video_response',
    label: 'Video Response',
    shortLabel: 'Video',
    category: 'open',
    scoringMode: 'manual',
    description: 'Short video pitch, lab demo, or language response.',
  },
  slide: {
    type: 'slide',
    label: 'Instructional Slide',
    shortLabel: 'Slide',
    category: 'content',
    scoringMode: 'ungraded',
    description: 'Rich teaching slide placed between interactive checkpoints.',
  },
};

export interface QuestionMedia {
  url: string;
  type: 'image' | 'audio' | 'video';
  alt?: string;
}

export interface QuestionPayload {
  id: string;
  type: QuestionType;
  prompt: string;
  mediaUrl?: string;
  media?: QuestionMedia;
  slideContent?: string;
  points?: number;
  timeLimitSeconds?: number;
  timeLimitSec?: number;
  explanation?: string;
  standards?: string[];
  rubric?: string;
  options?: Array<{
    id: string;
    text: string;
    isCorrect?: boolean;
    matchTarget?: string;
    category?: string;
  }>;
  config?: Record<string, any>;
  answerKey?: any;
}

export interface SubmissionResponse {
  selectedOptionIds?: string[];
  textAnswer?: string;
  orderedIds?: string[];
  matchingPairs?: Record<string, string>;
  categoryAssignments?: Record<string, string>;
  blanks?: string[];
  dropdowns?: Record<string, string>;
  mathExpression?: string;
  point?: { x: number; y: number };
  labels?: Record<string, string>;
  placements?: Record<string, string>;
  points?: Array<{ x: number; y: number }>;
  drawingData?: string;
  audioUrl?: string;
  videoUrl?: string;
  note?: string;
}

export const questionConfigSchemas: Record<QuestionType, z.ZodTypeAny> = {
  multiple_choice: z.object({ options: z.array(z.object({ id: z.string(), text: z.string() })).optional() }).passthrough(),
  multiple_select: z.object({ options: z.array(z.object({ id: z.string(), text: z.string() })).optional() }).passthrough(),
  true_false: z.object({ options: z.array(z.object({ id: z.string(), text: z.string() })).optional() }).passthrough(),
  short_text: z.object({ caseSensitive: z.boolean().optional(), maxLength: z.number().optional() }).passthrough(),
  poll: z.object({ options: z.array(z.object({ id: z.string(), text: z.string() })).optional() }).passthrough(),
  word_cloud: z.object({ maxWords: z.number().optional() }).passthrough(),
  reorder: z.object({ items: z.array(z.object({ id: z.string(), text: z.string() })).optional() }).passthrough(),
  matching: z.object({
    prompts: z.array(z.object({ id: z.string(), text: z.string() })).optional(),
    targets: z.array(z.string()).optional(),
  }).passthrough(),
  categorize: z.object({
    items: z.array(z.object({ id: z.string(), text: z.string() })).optional(),
    categories: z.array(z.string()).optional(),
  }).passthrough(),
  slide: z.object({ slideContent: z.string().optional() }).passthrough(),
  fill_blank: z.object({
    template: z.string().default(''),
    caseSensitive: z.boolean().optional(),
    blanksCount: z.number().optional(),
  }).passthrough(),
  dropdown: z.object({
    template: z.string().optional(),
    slots: z.array(
      z.object({
        id: z.string(),
        label: z.string().optional(),
        options: z.array(z.object({ id: z.string(), text: z.string() })),
      })
    ).default([]),
  }).passthrough(),
  math_response: z.object({
    placeholder: z.string().optional(),
    tolerance: z.number().optional(),
    allowEquivalent: z.boolean().optional(),
  }).passthrough(),
  hotspot: z.object({
    imageUrl: z.string().default(''),
    hint: z.string().optional(),
  }).passthrough(),
  labeling: z.object({
    imageUrl: z.string().default(''),
    pins: z.array(z.object({ id: z.string(), x: z.number(), y: z.number(), hint: z.string().optional() })).default([]),
    labelChoices: z.array(z.string()).default([]),
  }).passthrough(),
  drag_drop: z.object({
    tokens: z.array(z.object({ id: z.string(), text: z.string() })).default([]),
    zones: z.array(z.object({ id: z.string(), label: z.string() })).default([]),
  }).passthrough(),
  graphing: z.object({
    minX: z.number().default(-5),
    maxX: z.number().default(5),
    minY: z.number().default(-5),
    maxY: z.number().default(5),
    mode: z.enum(['points', 'line']).default('points'),
  }).passthrough(),
  open_ended: z.object({ maxChars: z.number().optional(), promptHint: z.string().optional() }).passthrough(),
  draw: z.object({ backgroundUrl: z.string().optional() }).passthrough(),
  audio_response: z.object({ maxDurationSec: z.number().optional() }).passthrough(),
  video_response: z.object({ maxDurationSec: z.number().optional() }).passthrough(),
};

export const questionAnswerKeySchemas: Record<QuestionType, z.ZodTypeAny> = {
  multiple_choice: z.object({ correctOptionIds: z.array(z.string()).default([]) }).passthrough(),
  multiple_select: z.object({ correctOptionIds: z.array(z.string()).default([]) }).passthrough(),
  true_false: z.object({ correctOptionIds: z.array(z.string()).default([]) }).passthrough(),
  short_text: z.object({ acceptedAnswers: z.array(z.string()).default([]), caseSensitive: z.boolean().optional() }).passthrough(),
  poll: z.any().optional(),
  word_cloud: z.any().optional(),
  reorder: z.object({ orderedIds: z.array(z.string()).default([]) }).passthrough(),
  matching: z.object({ pairs: z.record(z.string(), z.string()).default({}) }).passthrough(),
  categorize: z.object({ assignments: z.record(z.string(), z.string()).default({}) }).passthrough(),
  slide: z.any().optional(),
  fill_blank: z.object({ acceptedPerBlank: z.array(z.array(z.string())).default([]) }).passthrough(),
  dropdown: z.object({ correctBySlot: z.record(z.string(), z.string()).default({}) }).passthrough(),
  math_response: z.object({ acceptedExpressions: z.array(z.string()).default([]), tolerance: z.number().optional() }).passthrough(),
  hotspot: z.object({
    targets: z.array(
      z.object({
        shape: z.enum(['circle', 'rect']).default('circle'),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        radius: z.number().optional(),
        width: z.number().optional(),
        height: z.number().optional(),
      })
    ).default([]),
  }).passthrough(),
  labeling: z.object({ pinLabels: z.record(z.string(), z.string()).default({}) }).passthrough(),
  drag_drop: z.object({ placements: z.record(z.string(), z.string()).default({}) }).passthrough(),
  graphing: z.object({
    expectedPoints: z.array(z.object({ x: z.number(), y: z.number() })).default([]),
    tolerance: z.number().optional(),
  }).passthrough(),
  open_ended: z.object({ sampleAnswer: z.string().optional() }).passthrough().optional(),
  draw: z.any().optional(),
  audio_response: z.any().optional(),
  video_response: z.any().optional(),
};

export const questionResponseSchemas: Record<QuestionType, z.ZodTypeAny> = {
  multiple_choice: z.object({ selectedOptionIds: z.array(z.string()).min(1) }),
  multiple_select: z.object({ selectedOptionIds: z.array(z.string()).min(1) }),
  true_false: z.object({ selectedOptionIds: z.array(z.string()).length(1) }),
  short_text: z.object({ textAnswer: z.string().min(1) }),
  poll: z.object({ selectedOptionIds: z.array(z.string()).min(1) }),
  word_cloud: z.object({ textAnswer: z.string().min(1) }),
  reorder: z.object({ orderedIds: z.array(z.string()).min(1) }),
  matching: z.object({ matchingPairs: z.record(z.string(), z.string()) }),
  categorize: z.object({ categoryAssignments: z.record(z.string(), z.string()) }),
  slide: z.object({ textAnswer: z.string().optional(), selectedOptionIds: z.array(z.string()).optional() }).passthrough(),
  fill_blank: z.object({ blanks: z.array(z.string()).min(1) }),
  dropdown: z.object({ dropdowns: z.record(z.string(), z.string()) }),
  math_response: z.object({ mathExpression: z.string().min(1) }),
  hotspot: z.object({ point: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }) }),
  labeling: z.object({ labels: z.record(z.string(), z.string()) }),
  drag_drop: z.object({ placements: z.record(z.string(), z.string()) }),
  graphing: z.object({ points: z.array(z.object({ x: z.number(), y: z.number() })).min(1) }),
  open_ended: z.object({ textAnswer: z.string().min(1) }),
  draw: z.object({ drawingData: z.string().min(1) }),
  audio_response: z.object({ audioUrl: z.string().min(1) }),
  video_response: z.object({ videoUrl: z.string().min(1) }),
};

const BaseQuestionEnvelope = z.object({
  id: z.string().min(1),
  type: z.enum(QUESTION_TYPES),
  prompt: z.string().default(''),
  points: z.number().min(0).optional(),
  timeLimitSeconds: z.number().min(0).optional(),
  timeLimitSec: z.number().min(0).optional(),
  config: z.record(z.string(), z.any()).optional(),
  answerKey: z.any().optional(),
  rubric: z.string().optional(),
  standards: z.array(z.string()).optional(),
}).passthrough();

export function validateQuestionPayload(q: any): { valid: boolean; errors: string[] } {
  const parsed = BaseQuestionEnvelope.safeParse(q);
  if (!parsed.success) {
    return { valid: false, errors: parsed.error.issues.map((i) => i.message) };
  }
  const t = parsed.data.type;
  const errors: string[] = [];
  if (parsed.data.config) {
    const cfg = questionConfigSchemas[t].safeParse(parsed.data.config);
    if (!cfg.success) errors.push(...cfg.error.issues.map((i) => `config: ${i.message}`));
  }
  if (parsed.data.answerKey !== undefined && parsed.data.answerKey !== null) {
    const keyRes = questionAnswerKeySchemas[t].safeParse(parsed.data.answerKey);
    if (!keyRes.success) errors.push(...keyRes.error.issues.map((i) => `answerKey: ${i.message}`));
  }
  return { valid: errors.length === 0, errors };
}

export function getDefaultQuestionPayload(type: QuestionType, id = `q_${Math.random().toString(36).slice(2, 9)}`): QuestionPayload {
  const base: QuestionPayload = {
    id,
    type,
    prompt: QUESTION_TYPE_META[type]?.label
      ? `${QUESTION_TYPE_META[type].label}: Enter prompt`
      : 'Enter question prompt',
    points: UNGRADED_QUESTION_TYPES.has(type) ? 0 : 100,
    timeLimitSeconds: type === 'slide' ? 0 : 30,
    explanation: '',
    standards: [],
    options: [],
    config: {},
    answerKey: undefined,
    rubric: MANUAL_GRADING_TYPES.has(type) ? 'Check conceptual accuracy, evidence, and clarity.' : '',
  };

  switch (type) {
    case 'multiple_choice':
      return {
        ...base,
        options: [
          { id: 'opt_1', text: 'Correct choice' },
          { id: 'opt_2', text: 'Distractor A' },
          { id: 'opt_3', text: 'Distractor B' },
          { id: 'opt_4', text: 'Distractor C' },
        ],
        config: {},
        answerKey: { correctOptionIds: ['opt_1'] },
      };
    case 'multiple_select':
      return {
        ...base,
        options: [
          { id: 'opt_1', text: 'Valid statement A' },
          { id: 'opt_2', text: 'Valid statement B' },
          { id: 'opt_3', text: 'Incorrect choice' },
          { id: 'opt_4', text: 'Distractor' },
        ],
        config: {},
        answerKey: { correctOptionIds: ['opt_1', 'opt_2'] },
      };
    case 'true_false':
      return {
        ...base,
        options: [
          { id: 'opt_true', text: 'True' },
          { id: 'opt_false', text: 'False' },
        ],
        answerKey: { correctOptionIds: ['opt_true'] },
      };
    case 'short_text':
      return {
        ...base,
        config: { caseSensitive: false },
        answerKey: { acceptedAnswers: ['sample answer'], caseSensitive: false },
      };
    case 'poll':
      return {
        ...base,
        points: 0,
        options: [
          { id: 'opt_1', text: 'Strongly Agree' },
          { id: 'opt_2', text: 'Agree' },
          { id: 'opt_3', text: 'Need Review' },
        ],
      };
    case 'word_cloud':
      return {
        ...base,
        points: 0,
        config: { maxWords: 3 },
      };
    case 'reorder':
      return {
        ...base,
        options: [
          { id: 'step_1', text: 'Step 1: Initialize' },
          { id: 'step_2', text: 'Step 2: Validate' },
          { id: 'step_3', text: 'Step 3: Persist' },
        ],
        answerKey: { orderedIds: ['step_1', 'step_2', 'step_3'] },
      };
    case 'matching':
      return {
        ...base,
        options: [
          { id: 'm_1', text: 'Osmosis' },
          { id: 'm_2', text: 'Diffusion' },
        ],
        config: { targets: ['Water movement across membrane', 'Solute spreading down gradient'] },
        answerKey: {
          pairs: {
            m_1: 'Water movement across membrane',
            m_2: 'Solute spreading down gradient',
          },
        },
      };
    case 'categorize':
      return {
        ...base,
        options: [
          { id: 'c_1', text: 'ATP' },
          { id: 'c_2', text: 'CO2' },
        ],
        config: { categories: ['Cellular Energy', 'Gas Exchange'] },
        answerKey: {
          assignments: {
            c_1: 'Cellular Energy',
            c_2: 'Gas Exchange',
          },
        },
      };
    case 'slide':
      return {
        ...base,
        prompt: 'Instructional Slide',
        slideContent: '### Concept Overview\n\nSummarize the core idea before launching the next checkpoint.',
        points: 0,
        timeLimitSeconds: 0,
      };
    case 'fill_blank':
      return {
        ...base,
        prompt: 'Complete the statement accurately.',
        config: { template: 'Water enters cells by [[blank]] down a [[blank]] gradient.', caseSensitive: false, blanksCount: 2 },
        answerKey: { acceptedPerBlank: [['osmosis'], ['concentration', 'water potential']] },
      };
    case 'dropdown':
      return {
        ...base,
        prompt: 'Choose the best option for each dropdown.',
        config: {
          template: 'In photosynthesis, [[slot_1]] produces [[slot_2]].',
          slots: [
            {
              id: 'slot_1',
              label: 'Organelle',
              options: [
                { id: 'chloroplast', text: 'chloroplast' },
                { id: 'mitochondria', text: 'mitochondria' },
              ],
            },
            {
              id: 'slot_2',
              label: 'Output',
              options: [
                { id: 'glucose', text: 'glucose' },
                { id: 'lactate', text: 'lactate' },
              ],
            },
          ],
        },
        answerKey: { correctBySlot: { slot_1: 'chloroplast', slot_2: 'glucose' } },
      };
    case 'math_response':
      return {
        ...base,
        prompt: 'Simplify or evaluate: \\frac{2}{4} + 0.5',
        config: { placeholder: 'e.g. 1 or 2/2', tolerance: 0.001, allowEquivalent: true },
        answerKey: { acceptedExpressions: ['1'], tolerance: 0.001 },
      };
    case 'hotspot':
      return {
        ...base,
        prompt: 'Click the highlighted region on the canvas.',
        config: { imageUrl: '', hint: 'Click near the target point (0.5, 0.5)' },
        answerKey: { targets: [{ shape: 'circle', x: 0.5, y: 0.5, radius: 0.15 }] },
      };
    case 'labeling':
      return {
        ...base,
        prompt: 'Assign the correct label to each numbered pin.',
        config: {
          imageUrl: '',
          pins: [
            { id: 'pin_1', x: 0.28, y: 0.4, hint: 'Control center' },
            { id: 'pin_2', x: 0.72, y: 0.62, hint: 'Energy factory' },
          ],
          labelChoices: ['Nucleus', 'Mitochondrion', 'Cell Wall'],
        },
        answerKey: { pinLabels: { pin_1: 'Nucleus', pin_2: 'Mitochondrion' } },
      };
    case 'drag_drop':
      return {
        ...base,
        prompt: 'Drag each token into its matching zone.',
        config: {
          tokens: [
            { id: 'tok_1', text: 'Producer' },
            { id: 'tok_2', text: 'Consumer' },
          ],
          zones: [
            { id: 'zone_auto', label: 'Autotroph' },
            { id: 'zone_hetero', label: 'Heterotroph' },
          ],
        },
        answerKey: { placements: { tok_1: 'zone_auto', tok_2: 'zone_hetero' } },
      };
    case 'graphing':
      return {
        ...base,
        prompt: 'Plot the target points (2, 3) and (-1, 1) on the coordinate grid.',
        config: { minX: -5, maxX: 5, minY: -5, maxY: 5, mode: 'points' },
        answerKey: { expectedPoints: [{ x: 2, y: 3 }, { x: -1, y: 1 }], tolerance: 0.25 },
      };
    case 'open_ended':
      return {
        ...base,
        prompt: 'Explain your reasoning in 2-4 sentences.',
        config: { maxChars: 1000 },
        answerKey: { sampleAnswer: 'Strong responses connect mechanism to observable outcomes.' },
      };
    case 'draw':
      return {
        ...base,
        prompt: 'Sketch the pathway or diagram below.',
        config: {},
      };
    case 'audio_response':
      return {
        ...base,
        prompt: 'Record or paste your verbal explanation.',
        config: { maxDurationSec: 90 },
      };
    case 'video_response':
      return {
        ...base,
        prompt: 'Record or share a short video demonstration.',
        config: { maxDurationSec: 120 },
      };
    default:
      return base;
  }
}

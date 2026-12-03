import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  deterministicScramble,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

export default {
  type: 'drag_drop',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const tokens = Array.isArray(q.config?.tokens) ? q.config.tokens : [];
    const zones = Array.isArray(q.config?.zones) ? q.config.zones : [];
    const placements =
      q.answerKey?.placements && typeof q.answerKey.placements === 'object'
        ? { ...q.answerKey.placements }
        : {};
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, tokens, zones },
      answerKey: { placements },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    if (includeAnswerKey) return q;
    const { answerKey, rubric, explanation, ...safe } = q;
    const scrambledTokens = deterministicScramble(
      q.config?.tokens || [],
      `dnd:${q.id || q.prompt}`
    );
    return {
      ...safe,
      options: q.options.map(stripOptionSecrets),
      config: { ...(q.config || {}), tokens: scrambledTokens },
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const expected = question?.answerKey?.placements || {};
    const tokenIds = Object.keys(expected);
    if (tokenIds.length === 0) return { credit: 0, correct: false, needsManualGrading: false };

    const submitted = sub.placements && typeof sub.placements === 'object' ? sub.placements : {};
    const hits = tokenIds.filter((id) => String(submitted[id] || '') === String(expected[id] || '')).length;

    return {
      credit: hits / tokenIds.length,
      correct: hits === tokenIds.length,
      needsManualGrading: false,
    };
  },
};

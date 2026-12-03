import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  deterministicScramble,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

export default {
  type: 'labeling',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const pinLabels =
      q.answerKey?.pinLabels && typeof q.answerKey.pinLabels === 'object'
        ? { ...q.answerKey.pinLabels }
        : {};
    const pins = Array.isArray(q.config?.pins) ? q.config.pins : [];
    const labelChoices = [
      ...new Set([...(q.config?.labelChoices || []), ...Object.values(pinLabels)].filter(Boolean)),
    ];
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, pins, labelChoices },
      answerKey: { pinLabels },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    if (includeAnswerKey) return q;
    const { answerKey, rubric, explanation, ...safe } = q;
    const choices = deterministicScramble(
      q.config?.labelChoices || [],
      `label:${q.id || q.prompt}`
    );
    return {
      ...safe,
      options: q.options.map(stripOptionSecrets),
      config: { ...(q.config || {}), labelChoices: choices },
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const pinLabels = question?.answerKey?.pinLabels || {};
    const pinIds = Object.keys(pinLabels);
    if (pinIds.length === 0) return { credit: 0, correct: false, needsManualGrading: false };

    const submitted = sub.labels && typeof sub.labels === 'object' ? sub.labels : {};
    const hits = pinIds.filter(
      (id) =>
        String(submitted[id] || '').trim().toLowerCase() ===
        String(pinLabels[id] || '').trim().toLowerCase()
    ).length;

    return {
      credit: hits / pinIds.length,
      correct: hits === pinIds.length,
      needsManualGrading: false,
    };
  },
};

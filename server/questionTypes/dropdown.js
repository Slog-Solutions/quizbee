import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  extractSubmissionResponse,
  reduceDistractorOptions,
  stripOptionSecrets,
} from './shared.js';

export default {
  type: 'dropdown',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const slots = Array.isArray(q.config?.slots) ? q.config.slots : [];
    const correctBySlot =
      q.answerKey?.correctBySlot && typeof q.answerKey.correctBySlot === 'object'
        ? { ...q.answerKey.correctBySlot }
        : {};
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, slots },
      answerKey: { correctBySlot },
    };
  },
  toPublic(question, { includeAnswerKey = false, accommodations = null } = {}) {
    const q = baseNormalizeQuestion(question);
    if (includeAnswerKey) return q;
    const { answerKey, rubric, explanation, ...safe } = q;
    const correctBySlot = q.answerKey?.correctBySlot || {};
    const slots = (q.config?.slots || []).map((slot) => ({
      ...slot,
      options: reduceDistractorOptions(
        slot.options || [],
        correctBySlot[slot.id] ? [correctBySlot[slot.id]] : [],
        accommodations
      ),
    }));
    return {
      ...safe,
      options: q.options.map(stripOptionSecrets),
      config: { ...(q.config || {}), slots },
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const correctBySlot = question?.answerKey?.correctBySlot || {};
    const slotIds = Object.keys(correctBySlot);
    if (slotIds.length === 0) return { credit: 0, correct: false, needsManualGrading: false };

    const chosen = sub.dropdowns && typeof sub.dropdowns === 'object' ? sub.dropdowns : {};
    const hits = slotIds.filter(
      (id) => String(chosen[id] || '') === String(correctBySlot[id] || '')
    ).length;

    return {
      credit: hits / slotIds.length,
      correct: hits === slotIds.length,
      needsManualGrading: false,
    };
  },
};

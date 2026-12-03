import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  deterministicScramble,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

function getOrderedIds(q) {
  if (Array.isArray(q?.answerKey?.orderedIds) && q.answerKey.orderedIds.length > 0) {
    return q.answerKey.orderedIds.map(String);
  }
  return (q.options || []).map((o) => String(o.id));
}

export default {
  type: 'reorder',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const orderedIds = getOrderedIds(q);
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      answerKey: { orderedIds },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    const orderedIds = getOrderedIds(q);
    if (includeAnswerKey) {
      return { ...q, answerKey: { orderedIds } };
    }
    const { answerKey, rubric, explanation, ...safe } = q;
    const publicOptions = deterministicScramble(
      q.options.map(stripOptionSecrets),
      q.id || q.prompt || 'reorder'
    );
    return { ...safe, options: publicOptions };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const expectedIds = getOrderedIds(question);
    const submitted =
      Array.isArray(sub.orderedIds) && sub.orderedIds.length > 0
        ? sub.orderedIds
        : Array.isArray(sub.selectedOptionIds)
        ? sub.selectedOptionIds
        : [];
    if (expectedIds.length === 0 || submitted.length !== expectedIds.length) {
      return { credit: 0, correct: false, needsManualGrading: false };
    }
    const exactMatches = expectedIds.filter((id, idx) => String(submitted[idx]) === id).length;
    return {
      credit: exactMatches / expectedIds.length,
      correct: exactMatches === expectedIds.length,
      needsManualGrading: false,
    };
  },
};

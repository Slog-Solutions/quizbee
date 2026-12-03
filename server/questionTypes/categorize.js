import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

function getAssignments(q) {
  const fromKey = q?.answerKey?.assignments;
  if (fromKey && typeof fromKey === 'object' && Object.keys(fromKey).length > 0) {
    return { ...fromKey };
  }
  const map = {};
  for (const opt of q.options || []) {
    if (opt?.id && opt?.category) map[opt.id] = String(opt.category);
  }
  return map;
}

export default {
  type: 'categorize',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const assignments = getAssignments(q);
    const categories = [...new Set(Object.values(assignments).filter(Boolean))].sort();
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, categories },
      answerKey: { assignments },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    const assignments = getAssignments(q);
    const categories = [
      ...new Set([...(q.config?.categories || []), ...Object.values(assignments)].filter(Boolean)),
    ].sort();
    if (includeAnswerKey) {
      return {
        ...q,
        options: q.options.map((o) => ({ ...o, category: assignments[o.id] ?? o.category })),
        config: { ...q.config, categories },
        answerKey: { assignments },
      };
    }
    const { answerKey, rubric, explanation, ...safe } = q;
    return {
      ...safe,
      options: q.options.map(stripOptionSecrets),
      categories,
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const assignments = getAssignments(question);
    const keys = Object.keys(assignments);
    if (keys.length === 0) return { credit: 0, correct: false, needsManualGrading: false };

    const submitted =
      sub.categoryAssignments && typeof sub.categoryAssignments === 'object'
        ? sub.categoryAssignments
        : {};
    const matched = keys.filter(
      (id) =>
        String(submitted[id] || '').trim().toLowerCase() ===
        String(assignments[id] || '').trim().toLowerCase()
    ).length;
    return {
      credit: matched / keys.length,
      correct: matched === keys.length,
      needsManualGrading: false,
    };
  },
};

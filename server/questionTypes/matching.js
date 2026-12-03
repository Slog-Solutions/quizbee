import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  deterministicScramble,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

function getPairs(q) {
  const fromKey = q?.answerKey?.pairs;
  if (fromKey && typeof fromKey === 'object' && Object.keys(fromKey).length > 0) {
    return { ...fromKey };
  }
  const pairs = {};
  for (const opt of q.options || []) {
    if (opt?.id && opt?.matchTarget) pairs[opt.id] = String(opt.matchTarget);
  }
  return pairs;
}

export default {
  type: 'matching',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const pairs = getPairs(q);
    const targets = [...new Set(Object.values(pairs).filter(Boolean))];
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: { ...q.config, targets },
      answerKey: { pairs },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    const pairs = getPairs(q);
    const targets = [...new Set([...(q.config?.targets || []), ...Object.values(pairs)].filter(Boolean))];
    if (includeAnswerKey) {
      return {
        ...q,
        options: q.options.map((o) => ({ ...o, matchTarget: pairs[o.id] ?? o.matchTarget })),
        config: { ...q.config, targets },
        answerKey: { pairs },
      };
    }
    const { answerKey, rubric, explanation, ...safe } = q;
    return {
      ...safe,
      options: q.options.map(stripOptionSecrets),
      matchTargets: deterministicScramble(targets, `match:${q.id || q.prompt}`),
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const pairs = getPairs(question);
    const keys = Object.keys(pairs);
    if (keys.length === 0) return { credit: 0, correct: false, needsManualGrading: false };

    const entries = sub.matchingPairs && typeof sub.matchingPairs === 'object' ? sub.matchingPairs : {};
    const matched = keys.filter(
      (id) => String(entries[id] || '').trim().toLowerCase() === String(pairs[id] || '').trim().toLowerCase()
    ).length;
    return {
      credit: matched / keys.length,
      correct: matched === keys.length,
      needsManualGrading: false,
    };
  },
};

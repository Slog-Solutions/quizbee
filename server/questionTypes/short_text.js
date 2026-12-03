import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

function getAcceptedAnswers(q) {
  if (Array.isArray(q?.answerKey?.acceptedAnswers) && q.answerKey.acceptedAnswers.length > 0) {
    return q.answerKey.acceptedAnswers.map((a) => String(a || '').trim()).filter(Boolean);
  }
  return (q.options || [])
    .filter((o) => o?.isCorrect !== false && o?.text)
    .map((o) => String(o.text).trim());
}

export default {
  type: 'short_text',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const acceptedAnswers = getAcceptedAnswers(q);
    const caseSensitive = Boolean(q.answerKey?.caseSensitive ?? q.config?.caseSensitive);
    return {
      ...q,
      options: [],
      config: { ...q.config, caseSensitive },
      answerKey: { acceptedAnswers, caseSensitive },
    };
  },
  toPublic(question, { includeAnswerKey = false } = {}) {
    const q = baseNormalizeQuestion(question);
    const acceptedAnswers = getAcceptedAnswers(q);
    if (includeAnswerKey) {
      const hydratedOptions =
        q.options.length > 0
          ? q.options
          : acceptedAnswers.map((text, idx) => ({ id: `st_${idx + 1}`, text, isCorrect: true }));
      return {
        ...q,
        options: hydratedOptions,
        answerKey: {
          acceptedAnswers,
          caseSensitive: Boolean(q.answerKey?.caseSensitive ?? q.config?.caseSensitive),
        },
      };
    }
    const { answerKey, rubric, explanation, ...safe } = q;
    return {
      ...safe,
      options: [],
      config: { ...(q.config || {}), caseSensitive: Boolean(q.config?.caseSensitive) },
    };
  },
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const rawInput = String(sub.textAnswer || '').trim();
    if (!rawInput) return { credit: 0, correct: false, needsManualGrading: false };

    const caseSensitive = Boolean(question?.answerKey?.caseSensitive ?? question?.config?.caseSensitive);
    const accepted = getAcceptedAnswers(question).map((a) =>
      caseSensitive ? a : a.toLowerCase()
    );
    const cmp = caseSensitive ? rawInput : rawInput.toLowerCase();
    const correct = accepted.includes(cmp);
    return { credit: correct ? 1 : 0, correct, needsManualGrading: false };
  },
};

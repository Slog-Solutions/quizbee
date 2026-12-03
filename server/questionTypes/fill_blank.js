import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  defaultToPublic,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

export default {
  type: 'fill_blank',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const acceptedPerBlank = Array.isArray(q.answerKey?.acceptedPerBlank)
      ? q.answerKey.acceptedPerBlank.map((arr) => (Array.isArray(arr) ? arr.map(String) : [String(arr)]))
      : [];
    const template = String(q.config?.template ?? q.prompt ?? '');
    const tokenMatches = template.match(/\[\[blank\]\]/gi);
    const blanksCount = q.config?.blanksCount ?? (tokenMatches ? tokenMatches.length : acceptedPerBlank.length || 1);
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: {
        ...q.config,
        template,
        caseSensitive: Boolean(q.config?.caseSensitive ?? q.answerKey?.caseSensitive),
        blanksCount,
      },
      answerKey: { acceptedPerBlank },
    };
  },
  toPublic: defaultToPublic,
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const acceptedPerBlank = question?.answerKey?.acceptedPerBlank || [];
    if (!Array.isArray(acceptedPerBlank) || acceptedPerBlank.length === 0) {
      return { credit: 0, correct: false, needsManualGrading: false };
    }
    const caseSensitive = Boolean(question?.config?.caseSensitive ?? question?.answerKey?.caseSensitive);
    const submitted = Array.isArray(sub.blanks)
      ? sub.blanks
      : sub.textAnswer
      ? [sub.textAnswer]
      : [];

    let hits = 0;
    for (let i = 0; i < acceptedPerBlank.length; i++) {
      const val = String(submitted[i] || '').trim();
      const cmp = caseSensitive ? val : val.toLowerCase();
      const accepted = (acceptedPerBlank[i] || []).map((a) => {
        const s = String(a || '').trim();
        return caseSensitive ? s : s.toLowerCase();
      });
      if (cmp && accepted.includes(cmp)) hits += 1;
    }

    return {
      credit: hits / acceptedPerBlank.length,
      correct: hits === acceptedPerBlank.length,
      needsManualGrading: false,
    };
  },
};

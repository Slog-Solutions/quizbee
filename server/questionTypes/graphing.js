import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  defaultToPublic,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

export default {
  type: 'graphing',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const expectedPoints = Array.isArray(q.answerKey?.expectedPoints)
      ? q.answerKey.expectedPoints.map((p) => ({ x: Number(p.x), y: Number(p.y) }))
      : [];
    const tolerance = Number(q.answerKey?.tolerance ?? q.config?.tolerance ?? 0.25);
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      config: {
        minX: Number(q.config?.minX ?? -5),
        maxX: Number(q.config?.maxX ?? 5),
        minY: Number(q.config?.minY ?? -5),
        maxY: Number(q.config?.maxY ?? 5),
        mode: q.config?.mode === 'line' ? 'line' : 'points',
      },
      answerKey: { expectedPoints, tolerance },
    };
  },
  toPublic: defaultToPublic,
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const expected = question?.answerKey?.expectedPoints || [];
    const submitted = Array.isArray(sub.points) ? sub.points : [];
    if (expected.length === 0 || submitted.length === 0) {
      return { credit: 0, correct: false, needsManualGrading: false };
    }

    const tol = Number(question?.answerKey?.tolerance ?? 0.25);
    const usedSubmitted = new Set();
    let hits = 0;

    for (const exp of expected) {
      const idx = submitted.findIndex(
        (pt, i) =>
          !usedSubmitted.has(i) &&
          Math.hypot(Number(pt.x) - Number(exp.x), Number(pt.y) - Number(exp.y)) <= tol
      );
      if (idx >= 0) {
        usedSubmitted.add(idx);
        hits += 1;
      }
    }

    const denom = Math.max(expected.length, submitted.length);
    const credit = hits / denom;
    const correct = hits === expected.length && submitted.length === expected.length;
    return { credit, correct, needsManualGrading: false };
  },
};

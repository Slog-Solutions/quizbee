import { validateQuestionPayload } from '../../shared/questionTypes.ts';
import {
  baseNormalizeQuestion,
  defaultToPublic,
  extractSubmissionResponse,
  stripOptionSecrets,
} from './shared.js';

function isPointInsideTarget(pt, target) {
  const px = Number(pt?.x);
  const py = Number(pt?.y);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return false;

  const shape = target?.shape || 'circle';
  if (shape === 'rect') {
    const w = Number(target.width ?? 0.2);
    const h = Number(target.height ?? 0.2);
    return Math.abs(px - Number(target.x)) <= w / 2 && Math.abs(py - Number(target.y)) <= h / 2;
  }

  const r = Number(target.radius ?? 0.15);
  return Math.hypot(px - Number(target.x), py - Number(target.y)) <= r;
}

export default {
  type: 'hotspot',
  validate: validateQuestionPayload,
  normalizeForStorage(question) {
    const q = baseNormalizeQuestion(question);
    const targets = Array.isArray(q.answerKey?.targets) ? q.answerKey.targets : [];
    return {
      ...q,
      options: q.options.map(stripOptionSecrets),
      answerKey: { targets },
    };
  },
  toPublic: defaultToPublic,
  grade(question, submission) {
    const sub = extractSubmissionResponse(submission);
    const targets = question?.answerKey?.targets || [];
    if (!sub.point || targets.length === 0) {
      return { credit: 0, correct: false, needsManualGrading: false };
    }
    const correct = targets.some((t) => isPointInsideTarget(sub.point, t));
    return { credit: correct ? 1 : 0, correct, needsManualGrading: false };
  },
};

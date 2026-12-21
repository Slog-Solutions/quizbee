import { validateQuestionPayload } from '../../shared/questionTypes.ts';

export const toPlain = (doc) =>
  doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...(doc || {}) };

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function deterministicScramble(items, seedStr) {
  if (!Array.isArray(items) || items.length <= 1) return items ? [...items] : [];
  const arr = [...items];
  let seed = hashString(String(seedStr || 'quizbee'));
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const sameAsInput = arr.every((item, idx) => item === items[idx]);
  if (sameAsInput && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function extractSubmissionResponse(submission = {}) {
  if (submission && submission.response && typeof submission.response === 'object') {
    return { ...submission, ...submission.response };
  }
  return submission || {};
}

export function getPlainOptions(q) {
  return (q.options || []).map((opt) => toPlain(opt));
}

export function stripOptionSecrets(opt) {
  const o = toPlain(opt);
  const { isCorrect, matchTarget, category, ...rest } = o;
  return rest;
}

export function extractCorrectOptionIds(q) {
  const fromKey = q?.answerKey?.correctOptionIds;
  if (Array.isArray(fromKey) && fromKey.length > 0) {
    return [...new Set(fromKey.map(String))];
  }
  return (q?.options || []).filter((o) => o?.isCorrect).map((o) => String(o.id));
}

export function reduceDistractorOptions(options, correctIds, accommodations = null) {
  if (!accommodations?.reducedOptions || !Array.isArray(options) || options.length <= 2) {
    return options;
  }
  const correctSet = new Set(correctIds || []);
  let removed = false;
  const filtered = [];
  for (const opt of options) {
    if (!removed && !correctSet.has(opt.id) && options.length - 1 >= 2) {
      removed = true;
      continue;
    }
    filtered.push(opt);
  }
  return filtered;
}

export function isUnsafeUrlProtocol(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const cleaned = rawUrl.replace(/[\u0000-\u0020\u007f]/g, '').toLowerCase();
  return (
    cleaned.startsWith('javascript:') ||
    cleaned.startsWith('vbscript:') ||
    cleaned.startsWith('data:text/html') ||
    cleaned.startsWith('data:image/svg')
  );
}

export function sanitizeSafeMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || isUnsafeUrlProtocol(trimmed)) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function clampQuestionPoints(val, fallback = 100) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(10000, Math.max(0, num)));
}

export function clampTimeLimitSeconds(val, fallback = 30) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.min(3600, Math.max(0, num)));
}

export function baseNormalizeQuestion(question) {
  const q = toPlain(question);
  const defaultTime = q.type === 'slide' ? 0 : 30;
  const timeLimitSeconds = clampTimeLimitSeconds(q.timeLimitSeconds ?? q.timeLimitSec, defaultTime);
  const points = clampQuestionPoints(q.points, 100);
  const safeMediaUrl = q.mediaUrl !== undefined ? sanitizeSafeMediaUrl(q.mediaUrl) : undefined;
  const safeMediaObj =
    q.media && typeof q.media === 'object'
      ? {
          ...q.media,
          url: q.media.url !== undefined ? sanitizeSafeMediaUrl(q.media.url) : q.media.url,
        }
      : undefined;
  const safeConfig = q.config && typeof q.config === 'object' ? { ...q.config } : {};
  if (safeConfig.imageUrl !== undefined) {
    safeConfig.imageUrl = sanitizeSafeMediaUrl(safeConfig.imageUrl);
  }

  return {
    ...q,
    id: q.id || `q_${Math.random().toString(36).slice(2, 9)}`,
    prompt: q.prompt ?? '',
    points,
    timeLimitSeconds,
    timeLimitSec: timeLimitSeconds,
    ...(safeMediaUrl !== undefined ? { mediaUrl: safeMediaUrl } : {}),
    ...(safeMediaObj !== undefined ? { media: safeMediaObj } : {}),
    standards: Array.isArray(q.standards) ? q.standards : [],
    config: safeConfig,
    options: getPlainOptions(q).map((opt) => ({
      ...opt,
      ...(opt.imageUrl !== undefined ? { imageUrl: sanitizeSafeMediaUrl(opt.imageUrl) } : {}),
      ...(opt.mediaUrl !== undefined ? { mediaUrl: sanitizeSafeMediaUrl(opt.mediaUrl) } : {}),
    })),
  };
}

export function defaultToPublic(question, { includeAnswerKey = false, accommodations = null } = {}) {
  const q = baseNormalizeQuestion(question);
  if (includeAnswerKey) {
    return q;
  }
  const { answerKey, rubric, explanation, ...safe } = q;
  return {
    ...safe,
    options: q.options.map(stripOptionSecrets),
  };
}

export function createSimpleChoiceHandler(type, { allowMultiple = false } = {}) {
  return {
    type,
    validate: validateQuestionPayload,
    normalizeForStorage(question) {
      const q = baseNormalizeQuestion(question);
      const correctIds = extractCorrectOptionIds(q);
      return {
        ...q,
        options: q.options.map(stripOptionSecrets),
        answerKey: { ...(q.answerKey || {}), correctOptionIds: correctIds },
      };
    },
    toPublic(question, { includeAnswerKey = false, accommodations = null } = {}) {
      const q = baseNormalizeQuestion(question);
      const correctIds = extractCorrectOptionIds(q);
      if (includeAnswerKey) {
        const correctSet = new Set(correctIds);
        return {
          ...q,
          options: q.options.map((o) => ({ ...o, isCorrect: correctSet.has(o.id) })),
          answerKey: { ...(q.answerKey || {}), correctOptionIds: correctIds },
        };
      }
      const { answerKey, rubric, explanation, ...safe } = q;
      let publicOptions = q.options.map(stripOptionSecrets);
      publicOptions = reduceDistractorOptions(publicOptions, correctIds, accommodations);
      return { ...safe, options: publicOptions };
    },
    grade(question, submission) {
      const sub = extractSubmissionResponse(submission);
      const selected = Array.isArray(sub.selectedOptionIds) ? sub.selectedOptionIds : [];
      const correctIds = extractCorrectOptionIds(question);

      if (!allowMultiple) {
        const correct = Boolean(selected.length === 1 && correctIds.includes(selected[0]));
        return { credit: correct ? 1 : 0, correct, needsManualGrading: false };
      }

      if (correctIds.length === 0) {
        return { credit: 0, correct: false, needsManualGrading: false };
      }
      const uniqueSelected = [...new Set(selected)];
      const hits = uniqueSelected.filter((id) => correctIds.includes(id)).length;
      const falsePositives = uniqueSelected.filter((id) => !correctIds.includes(id)).length;
      const allCorrectSelected =
        uniqueSelected.length === correctIds.length && hits === correctIds.length;
      const credit = allCorrectSelected
        ? 1
        : Math.max(0, (hits - falsePositives) / correctIds.length);
      return { credit, correct: allCorrectSelected, needsManualGrading: false };
    },
  };
}

export function createUngradedHandler(type) {
  return {
    type,
    validate: validateQuestionPayload,
    normalizeForStorage(question) {
      const q = baseNormalizeQuestion(question);
      return {
        ...q,
        points: Number(q.points ?? 0),
        options: q.options.map(stripOptionSecrets),
      };
    },
    toPublic: defaultToPublic,
    grade() {
      return { credit: 1, correct: true, needsManualGrading: false };
    },
  };
}

export function createManualHandler(type) {
  return {
    type,
    validate: validateQuestionPayload,
    normalizeForStorage(question) {
      const q = baseNormalizeQuestion(question);
      return {
        ...q,
        options: q.options.map(stripOptionSecrets),
      };
    },
    toPublic: defaultToPublic,
    grade() {
      return { credit: 0, correct: false, needsManualGrading: true };
    },
  };
}

import multipleChoice from './multiple_choice.js';
import multipleSelect from './multiple_select.js';
import trueFalse from './true_false.js';
import shortText from './short_text.js';
import poll from './poll.js';
import wordCloud from './word_cloud.js';
import reorder from './reorder.js';
import matching from './matching.js';
import categorize from './categorize.js';
import slide from './slide.js';
import fillBlank from './fill_blank.js';
import dropdown from './dropdown.js';
import mathResponse from './math_response.js';
import hotspot from './hotspot.js';
import labeling from './labeling.js';
import dragDrop from './drag_drop.js';
import graphing from './graphing.js';
import openEnded from './open_ended.js';
import draw from './draw.js';
import audioResponse from './audio_response.js';
import videoResponse from './video_response.js';
import { defaultToPublic, baseNormalizeQuestion, extractCorrectOptionIds } from './shared.js';

export const QUESTION_HANDLERS = {
  multiple_choice: multipleChoice,
  multiple_select: multipleSelect,
  true_false: trueFalse,
  short_text: shortText,
  poll,
  word_cloud: wordCloud,
  reorder,
  matching,
  categorize,
  slide,
  fill_blank: fillBlank,
  dropdown,
  math_response: mathResponse,
  hotspot,
  labeling,
  drag_drop: dragDrop,
  graphing,
  open_ended: openEnded,
  draw,
  audio_response: audioResponse,
  video_response: videoResponse,
};

export function getQuestionHandler(type) {
  return QUESTION_HANDLERS[type] || null;
}

export function validateQuestion(question) {
  const handler = getQuestionHandler(question?.type);
  if (!handler) {
    return { valid: false, errors: [`Unsupported question type: ${question?.type || 'unknown'}`] };
  }
  return handler.validate(question);
}

export function normalizeQuestionForStorage(question) {
  const handler = getQuestionHandler(question?.type);
  if (!handler) return baseNormalizeQuestion(question);
  return handler.normalizeForStorage(question);
}

export function normalizeResourceQuestions(questions) {
  if (!Array.isArray(questions)) return [];
  return questions.map((q) => normalizeQuestionForStorage(q));
}

export function toPublicQuestion(question, { includeAnswerKey = false, accommodations = null } = {}) {
  if (!question) return question;
  const handler = getQuestionHandler(question.type);
  if (!handler) return defaultToPublic(question, { includeAnswerKey, accommodations });
  return handler.toPublic(question, { includeAnswerKey, accommodations });
}

export function gradeQuestion(question, submission = {}, { timeSpentSeconds = 10, accommodations = null } = {}) {
  if (!question) {
    return {
      credit: 0,
      correct: false,
      pointsEarned: 0,
      needsManualGrading: false,
      correctOptionIds: [],
    };
  }

  const handler = getQuestionHandler(question.type);
  const result = handler
    ? handler.grade(question, submission, { timeSpentSeconds, accommodations })
    : { credit: 0, correct: false, needsManualGrading: false };

  const basePoints = Number(question.points ?? 100);
  const rawLimit = Number(question.timeLimitSeconds ?? question.timeLimitSec ?? 30);
  const multiplier = Number(accommodations?.extraTimeMultiplier) > 0 ? Number(accommodations.extraTimeMultiplier) : 1;
  const effectiveLimit = rawLimit > 0 ? Math.round(rawLimit * multiplier) : 0;

  const clampedTime = Math.max(0, Math.min(effectiveLimit, Number(timeSpentSeconds) || 0));
  const speedBonus =
    result.correct && basePoints > 0 && effectiveLimit > 0
      ? Math.round(((effectiveLimit - clampedTime) / effectiveLimit) * (basePoints * 0.5))
      : 0;

  const pointsEarned = Math.round(basePoints * result.credit) + speedBonus;

  return {
    credit: result.credit,
    correct: result.correct,
    pointsEarned,
    needsManualGrading: Boolean(result.needsManualGrading),
    correctOptionIds: extractCorrectOptionIds(question),
  };
}

export function buildCorrectAnswerSummary(question) {
  if (!question || !question.type) return null;
  const options = Array.isArray(question.options) ? question.options : [];
  const optionTextById = new Map(options.map((o) => [String(o.id), String(o.text || '').trim()]));

  switch (question.type) {
    case 'multiple_choice':
    case 'multiple_select':
    case 'true_false': {
      const correctIds = extractCorrectOptionIds(question);
      const texts = correctIds
        .map((id) => optionTextById.get(String(id)) || '')
        .filter(Boolean);
      return texts.length > 0 ? texts.join(', ') : null;
    }
    case 'short_text': {
      const accepted = Array.isArray(question.answerKey?.acceptedAnswers)
        ? question.answerKey.acceptedAnswers.map((a) => String(a || '').trim()).filter(Boolean)
        : options.filter((o) => o?.isCorrect !== false && o?.text).map((o) => String(o.text).trim());
      return accepted.length > 0 ? accepted.join(' / ') : null;
    }
    case 'fill_blank': {
      const perBlank = Array.isArray(question.answerKey?.acceptedPerBlank)
        ? question.answerKey.acceptedPerBlank
        : [];
      if (perBlank.length === 0) return null;
      if (perBlank.length === 1) {
        const first = (perBlank[0] || []).map((v) => String(v || '').trim()).filter(Boolean);
        return first.length > 0 ? first.join(' / ') : null;
      }
      const parts = perBlank
        .map((arr, idx) => {
          const vals = (arr || []).map((v) => String(v || '').trim()).filter(Boolean);
          return vals.length > 0 ? `Blank ${idx + 1}: ${vals[0]}` : '';
        })
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'dropdown': {
      const slots = Array.isArray(question.config?.slots) ? question.config.slots : [];
      const correctBySlot = question.answerKey?.correctBySlot || {};
      const parts = Object.entries(correctBySlot)
        .map(([slotId, optId]) => {
          const slot = slots.find((s) => s.id === slotId);
          const opt = (slot?.options || []).find((o) => o.id === optId);
          const label = opt?.text || String(optId || '');
          return slot?.label ? `${slot.label}: ${label}` : label;
        })
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'math_response': {
      const exprs = Array.isArray(question.answerKey?.acceptedExpressions)
        ? question.answerKey.acceptedExpressions.map((e) => String(e || '').trim()).filter(Boolean)
        : [];
      return exprs.length > 0 ? exprs.join(' or ') : null;
    }
    case 'reorder': {
      const orderedIds = Array.isArray(question.answerKey?.orderedIds)
        ? question.answerKey.orderedIds
        : options.map((o) => String(o.id));
      const parts = orderedIds.map((id) => optionTextById.get(String(id)) || '').filter(Boolean);
      return parts.length > 0 ? parts.join(' → ') : null;
    }
    case 'matching': {
      const pairs = question.answerKey?.pairs || {};
      const parts = Object.entries(pairs)
        .map(([id, target]) => {
          const term = optionTextById.get(String(id)) || id;
          return `${term} → ${target}`;
        })
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'categorize': {
      const assignments = question.answerKey?.assignments || {};
      const parts = Object.entries(assignments)
        .map(([id, cat]) => `${optionTextById.get(String(id)) || id} → ${cat}`)
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'labeling': {
      const pins = Array.isArray(question.config?.pins) ? question.config.pins : [];
      const pinLabels = question.answerKey?.pinLabels || {};
      const parts = Object.entries(pinLabels)
        .map(([pinId, lbl], idx) => {
          const pin = pins.find((p) => p.id === pinId);
          return `${pin?.label || `Pin ${idx + 1}`}: ${lbl}`;
        })
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'drag_drop': {
      const tokens = Array.isArray(question.config?.tokens) ? question.config.tokens : [];
      const zones = Array.isArray(question.config?.zones) ? question.config.zones : [];
      const placements = question.answerKey?.placements || {};
      const parts = Object.entries(placements)
        .map(([tid, zid]) => {
          const tok = tokens.find((t) => t.id === tid)?.text || tid;
          const zone = zones.find((z) => z.id === zid)?.label || zid;
          return `${tok} → ${zone}`;
        })
        .filter(Boolean);
      return parts.length > 0 ? parts.join(' • ') : null;
    }
    case 'graphing': {
      const pts = Array.isArray(question.answerKey?.expectedPoints)
        ? question.answerKey.expectedPoints
        : [];
      return pts.length > 0 ? pts.map((p) => `(${p.x}, ${p.y})`).join(', ') : null;
    }
    case 'hotspot': {
      const targets = Array.isArray(question.answerKey?.targets) ? question.answerKey.targets : [];
      const labels = targets.map((t) => t.label).filter(Boolean);
      return labels.length > 0
        ? labels.join(', ')
        : targets.length > 0
        ? `Target point (${Math.round(Number(targets[0].x || 0) * 100)}%, ${Math.round(Number(targets[0].y || 0) * 100)}%)`
        : null;
    }
    default:
      return null;
  }
}

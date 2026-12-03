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

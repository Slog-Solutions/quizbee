import { toPublicQuestion as projectPublicQuestion } from '../questionTypes/index.js';

/**
 * Resource & Question Serializer
 * Ensures secret answer keys (`options[].isCorrect`, `matchTarget`, `category`,
 * `short_text` accepted answers, `reorder` canonical order, `answerKey`, `rubric`, `explanation`)
 * are NEVER leaked to learners or public session endpoints unless explicitly authorized.
 */
export function toPublicQuestion(
  question,
  { includeAnswerKey = false, accommodations = null } = {}
) {
  return projectPublicQuestion(question, { includeAnswerKey, accommodations });
}

export function toPublicResource(
  resource,
  { includeAnswerKey = false, revealedQuestionIndex = -1, accommodations = null } = {}
) {
  if (!resource) return resource;
  const r = typeof resource.toObject === 'function' ? resource.toObject() : { ...resource };
  return {
    ...r,
    questions: (r.questions || []).map((q, idx) =>
      toPublicQuestion(q, {
        includeAnswerKey: Boolean(
          includeAnswerKey || (revealedQuestionIndex >= 0 && idx === revealedQuestionIndex)
        ),
        accommodations,
      })
    ),
  };
}

export function toPublicParticipant(
  participant,
  { includeAnswers = false, includeScore = true } = {}
) {
  if (!participant) return participant;
  const answeredCount = Object.keys(participant.answers || {}).length;
  if (includeAnswers && includeScore) {
    return { ...participant, answeredCount };
  }
  const { answers, email, ...withoutAnswers } = participant;
  if (includeScore) {
    return { ...withoutAnswers, answeredCount };
  }
  const { score: _s, streak: _st, accuracyPercent: _a, ...withoutScore } = withoutAnswers;
  return { ...withoutScore, answeredCount };
}

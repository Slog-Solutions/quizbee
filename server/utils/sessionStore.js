import { SEED_SESSIONS, SEED_RESOURCES } from '../data/seedData.js';

// Unified in-memory session store shared between REST routes and Socket.io
export const liveSessions = { ...SEED_SESSIONS };

// Unified in-memory resource lookup (updated when resources are created/edited)
export const resourceRegistry = new Map(SEED_RESOURCES.map((r) => [r.id, r]));

export const registerResourceInStore = (resource) => {
  if (resource?.id) {
    resourceRegistry.set(resource.id, resource);
  }
};

/**
 * Server-side answer grading so clients cannot spoof isCorrect or pointsEarned.
 */
export const gradeAnswer = (resourceId, questionId, selectedOptionIds = [], textAnswer = '', timeSpentSeconds = 10) => {
  const resource = resourceRegistry.get(resourceId);
  const question = resource?.questions?.find((q) => q.id === questionId);

  if (!question) {
    return { isCorrect: false, pointsEarned: 0, correctOptionIds: [] };
  }

  let isCorrect = false;
  const correctOptionIds = (question.options || []).filter((o) => o.isCorrect).map((o) => o.id);

  if (question.type === 'multiple_choice' || question.type === 'true_false') {
    isCorrect = Boolean(
      selectedOptionIds.length === 1 && correctOptionIds.includes(selectedOptionIds[0])
    );
  } else if (question.type === 'multiple_select') {
    isCorrect =
      selectedOptionIds.length === correctOptionIds.length &&
      selectedOptionIds.every((id) => correctOptionIds.includes(id));
  } else if (question.type === 'short_text') {
    const cleanInput = (textAnswer || '').trim().toLowerCase();
    isCorrect = (question.options || []).some(
      (o) => o.text && o.text.trim().toLowerCase() === cleanInput
    );
  } else {
    // Poll, word_cloud, slide
    isCorrect = true;
  }

  const basePoints = question.points || 100;
  const limit = question.timeLimitSeconds || 30;
  const clampedTime = Math.max(0, Math.min(limit, Number(timeSpentSeconds) || 0));
  const speedBonus = isCorrect ? Math.round(((limit - clampedTime) / limit) * (basePoints * 0.5)) : 0;

  return {
    isCorrect,
    pointsEarned: isCorrect ? basePoints + speedBonus : 0,
    correctOptionIds,
  };
};

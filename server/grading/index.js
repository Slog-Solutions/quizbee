import { UNGRADED_QUESTION_TYPES, MANUAL_GRADING_TYPES } from '../../shared/questionTypes.ts';

/**
 * Single Unified Server-Side Grader
 * Grades all 10 Phase-1 question types accurately and consistently.
 * Returns { credit: number (0..1), correct: boolean, pointsEarned: number, needsManualGrading: boolean, correctOptionIds: string[] }
 */
export function gradeQuestionResponse(
  question,
  submission = {},
  { timeSpentSeconds = 10 } = {}
) {
  if (!question) {
    return {
      credit: 0,
      correct: false,
      pointsEarned: 0,
      needsManualGrading: false,
      correctOptionIds: [],
    };
  }

  const {
    selectedOptionIds = [],
    textAnswer = '',
    orderedIds = [],
    matchingPairs = {},
    categoryAssignments = {},
  } = submission;

  const options = question.options || [];
  const correctOptionIds = options.filter((o) => o.isCorrect).map((o) => o.id);
  const type = question.type;

  let credit = 0;
  let correct = false;
  let needsManualGrading = false;

  if (UNGRADED_QUESTION_TYPES.has(type)) {
    credit = 1;
    correct = true;
  } else if (MANUAL_GRADING_TYPES.has(type)) {
    credit = 0;
    correct = false;
    needsManualGrading = true;
  } else if (type === 'multiple_choice' || type === 'true_false') {
    correct = Boolean(
      selectedOptionIds.length === 1 && correctOptionIds.includes(selectedOptionIds[0])
    );
    credit = correct ? 1 : 0;
  } else if (type === 'multiple_select') {
    if (correctOptionIds.length > 0) {
      const uniqueSelected = [...new Set(selectedOptionIds)];
      const allCorrectSelected =
        uniqueSelected.length === correctOptionIds.length &&
        uniqueSelected.every((id) => correctOptionIds.includes(id));
      correct = allCorrectSelected;
      if (allCorrectSelected) {
        credit = 1;
      } else {
        // Partial credit: fraction of correct selections minus false positives
        const hits = uniqueSelected.filter((id) => correctOptionIds.includes(id)).length;
        const falsePositives = uniqueSelected.filter((id) => !correctOptionIds.includes(id)).length;
        credit = Math.max(0, (hits - falsePositives) / correctOptionIds.length);
      }
    }
  } else if (type === 'short_text') {
    const cleanInput = String(textAnswer || '').trim().toLowerCase();
    const accepted = options
      .filter((o) => o.isCorrect !== false && o.text)
      .map((o) => o.text.trim().toLowerCase());
    correct = Boolean(cleanInput && accepted.includes(cleanInput));
    credit = correct ? 1 : 0;
  } else if (type === 'reorder') {
    // Options array order IS the expected chronological/ranked sequence unless specified
    const expectedIds = options.map((o) => o.id);
    const submitted = Array.isArray(orderedIds) && orderedIds.length > 0 ? orderedIds : selectedOptionIds;
    if (expectedIds.length > 0 && submitted.length === expectedIds.length) {
      const exactMatches = expectedIds.filter((id, idx) => submitted[idx] === id).length;
      credit = exactMatches / expectedIds.length;
      correct = exactMatches === expectedIds.length;
    }
  } else if (type === 'matching') {
    // Expect matchingPairs: { [optionId]: matchTarget } or ordered selectedOptionIds fallback
    const pairOptions = options.filter((o) => o.matchTarget);
    if (pairOptions.length > 0) {
      const entries =
        matchingPairs && typeof matchingPairs === 'object' && Object.keys(matchingPairs).length > 0
          ? matchingPairs
          : {};
      const matched = pairOptions.filter(
        (o) => String(entries[o.id] || '').trim().toLowerCase() === String(o.matchTarget).trim().toLowerCase()
      ).length;
      credit = matched / pairOptions.length;
      correct = matched === pairOptions.length;
    }
  } else if (type === 'categorize') {
    // Expect categoryAssignments: { [optionId]: category }
    const catOptions = options.filter((o) => o.category);
    if (catOptions.length > 0) {
      const assignments = categoryAssignments && typeof categoryAssignments === 'object' ? categoryAssignments : {};
      const matched = catOptions.filter(
        (o) => String(assignments[o.id] || '').trim().toLowerCase() === String(o.category).trim().toLowerCase()
      ).length;
      credit = matched / catOptions.length;
      correct = matched === catOptions.length;
    }
  }

  const basePoints = question.points ?? 100;
  const limit = question.timeLimitSeconds || 30;
  const clampedTime = Math.max(0, Math.min(limit, Number(timeSpentSeconds) || 0));
  const speedBonus =
    correct && basePoints > 0 && limit > 0
      ? Math.round(((limit - clampedTime) / limit) * (basePoints * 0.5))
      : 0;
  const pointsEarned = Math.round(basePoints * credit) + speedBonus;

  return {
    credit,
    correct,
    pointsEarned,
    needsManualGrading,
    correctOptionIds,
  };
}

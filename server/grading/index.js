import { gradeQuestion } from '../questionTypes/index.js';

/**
 * Single Unified Server-Side Grader delegating to per-type handlers in server/questionTypes/.
 */
export function gradeQuestionResponse(
  question,
  submission = {},
  { timeSpentSeconds = 10, accommodations = null } = {}
) {
  return gradeQuestion(question, submission, { timeSpentSeconds, accommodations });
}

import { Session } from '../models/Session.js';

const hasUnsafeKey = (val) => /[.$]/.test(String(val || ''));

export const sessionRepo = {
  async findAll(filter = {}) {
    return Session.find(filter, '-__v').sort({ createdAt: -1 }).lean();
  },

  async findByCodeOrId(codeOrId) {
    const clean = String(codeOrId || '').trim().toUpperCase();
    return Session.findOne({ $or: [{ joinCode: clean }, { id: codeOrId }] }, '-__v').lean();
  },

  async create(data) {
    const doc = await Session.create(data);
    return doc.toObject();
  },

  async saveSession(sessionObj) {
    return Session.findOneAndUpdate(
      { joinCode: sessionObj.joinCode },
      { $set: sessionObj },
      { returnDocument: 'after', upsert: true, lean: true }
    );
  },

  async updateFields(joinCode, updates) {
    const clean = String(joinCode || '').trim().toUpperCase();
    return Session.findOneAndUpdate(
      { joinCode: clean },
      { $set: updates },
      { returnDocument: 'after', lean: true }
    );
  },

  /**
   * Atomically sets a single participant without clobbering sibling participants.
   */
  async upsertParticipant(joinCode, pid, participantObj) {
    if (hasUnsafeKey(pid)) throw new Error('Invalid participantId');
    const clean = String(joinCode || '').trim().toUpperCase();
    return Session.findOneAndUpdate(
      { joinCode: clean },
      { $set: { [`participants.${pid}`]: participantObj } },
      { returnDocument: 'after', lean: true }
    );
  },

  /**
   * Atomically records a single participant's answer for a single question.
   * Guards against duplicate submissions on the same question and avoids overwriting sibling players.
   */
  async recordParticipantAnswer(
    joinCode,
    pid,
    questionId,
    answerRecord,
    { pointsEarned = 0, nextStreak = 0, nextAccuracyPercent = 0, isFinished = false } = {}
  ) {
    if (hasUnsafeKey(pid) || hasUnsafeKey(questionId)) {
      throw new Error('Invalid participantId or questionId');
    }
    const clean = String(joinCode || '').trim().toUpperCase();
    return Session.findOneAndUpdate(
      {
        joinCode: clean,
        status: 'in_progress',
        [`participants.${pid}`]: { $exists: true },
        [`participants.${pid}.answers.${questionId}`]: { $exists: false },
      },
      {
        $set: {
          [`participants.${pid}.answers.${questionId}`]: answerRecord,
          [`participants.${pid}.streak`]: nextStreak,
          [`participants.${pid}.accuracyPercent`]: nextAccuracyPercent,
          [`participants.${pid}.isFinished`]: isFinished,
        },
        $inc: {
          [`participants.${pid}.score`]: Number(pointsEarned) || 0,
        },
      },
      { returnDocument: 'after', lean: true }
    );
  },
};

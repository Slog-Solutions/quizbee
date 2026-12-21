import { attemptRepo } from '../repositories/attemptRepo.js';
import { reportRepo } from '../repositories/reportRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { studentProfileRepo } from '../repositories/studentProfileRepo.js';

/**
 * Generates real Attempt documents and an aggregated Report from a finished Session.
 */
export const reportService = {
  async buildFromSession(session) {
    if (!session) throw new Error('Session is required to build report');

    const existing = await reportRepo.findByIdOrSessionId(session.id);
    if (existing) return existing;

    const resource = await resourceRepo.findById(session.resourceId);
    const participantsList = Object.values(session.participants || {});
    const questions = resource?.questions || [];

    const attemptPromises = participantsList.map((p) => {
      const attemptId = `att_${session.id}_${p.id}`;
      const answers = p.answers || {};
      const needsManual = Object.values(answers).some((a) => Boolean(a?.needsManualGrading));
      return attemptRepo
        .create({
          id: attemptId,
          sessionId: session.id,
          joinCode: session.joinCode,
          assignmentId: session.assignmentId || undefined,
          classId: session.classId || undefined,
          orgId: session.orgId || 'org_campus',
          resourceId: session.resourceId,
          resourceTitle: session.resourceTitle || resource?.title || 'Quiz',
          participantId: p.id,
          userId: p.userId || undefined,
          name: p.name,
          email: p.email || '',
          score: p.score || 0,
          accuracyPercent: p.accuracyPercent || 0,
          answers,
          needsManualGrading: needsManual,
          status: 'completed',
          completedAt: new Date().toISOString(),
        })
        .catch(() => null);
    });
    await Promise.all(attemptPromises);

    // Reward authenticated learners with real XP & Coins based on verified participation/accuracy
    const rewardPromises = participantsList
      .filter((p) => Boolean(p?.userId))
      .map((p) => {
        const acc = Math.max(0, Math.min(100, Number(p.accuracyPercent) || 0));
        const earnedXp = Math.round(15 + acc * 1.2 + Math.min(Number(p.score) || 0, 500) / 10);
        const earnedCoins = Math.max(5, Math.round(acc / 5));
        return studentProfileRepo
          .awardProgress(p.userId, { xpDelta: earnedXp, coinsDelta: earnedCoins })
          .catch(() => null);
      });
    await Promise.all(rewardPromises);

    const totalParticipants = participantsList.length;
    const avgAccuracy = totalParticipants
      ? Math.round(
          (participantsList.reduce((acc, p) => acc + (p.accuracyPercent || 0), 0) /
            totalParticipants) *
            10
        ) / 10
      : 0;

    const allAnswerTimes = [];
    for (const p of participantsList) {
      for (const ans of Object.values(p.answers || {})) {
        if (typeof ans.timeSpentSeconds === 'number') {
          allAnswerTimes.push(ans.timeSpentSeconds);
        }
      }
    }
    const averageResponseTimeSeconds = allAnswerTimes.length
      ? Math.round((allAnswerTimes.reduce((a, b) => a + b, 0) / allAnswerTimes.length) * 10) / 10
      : 0;

    const questionBreakdown = questions.map((q) => {
      let totalResponses = 0;
      let correctResponses = 0;
      let timeSum = 0;
      const distractorCounts = {};

      for (const p of participantsList) {
        const ans = p.answers?.[q.id];
        if (!ans) continue;
        totalResponses += 1;
        if (ans.isCorrect) correctResponses += 1;
        timeSum += Number(ans.timeSpentSeconds) || 0;

        const chosen = Array.isArray(ans.selectedOptionIds) ? ans.selectedOptionIds : [];
        for (const optId of chosen) {
          const opt = (q.options || []).find((o) => o.id === optId);
          const label = opt?.text || optId;
          distractorCounts[label] = (distractorCounts[label] || 0) + 1;
        }
        if (ans.textAnswer) {
          distractorCounts[ans.textAnswer] = (distractorCounts[ans.textAnswer] || 0) + 1;
        }
      }

      return {
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        correctPercent: totalResponses ? Math.round((correctResponses / totalResponses) * 100) : 0,
        averageTimeSeconds: totalResponses ? Math.round((timeSum / totalResponses) * 10) / 10 : 0,
        distractorCounts,
      };
    });

    const reportDoc = await reportRepo.create({
      id: `rep_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
      sessionId: session.id,
      hostId: session.hostId || undefined,
      resourceId: session.resourceId,
      resourceTitle: session.resourceTitle,
      resourceType: session.resourceType || 'quiz',
      orgId: session.orgId || 'org_campus',
      classId: session.classId || undefined,
      mode: session.mode || 'live_instructor',
      selfPlay: Boolean(session.selfPlay),
      totalParticipants,
      completionRate: totalParticipants
        ? Math.round(
            (participantsList.filter((p) => Object.keys(p.answers || {}).length > 0).length /
              totalParticipants) *
              1000
          ) / 10
        : 0,
      averageScorePercent: avgAccuracy,
      averageResponseTimeSeconds,
      participants: participantsList.map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email || `${String(p.name).toLowerCase().replace(/\s+/g, '.')}@campus.edu`,
        score: p.score || 0,
        accuracyPercent: p.accuracyPercent || 0,
        status: 'completed',
        completedAt: new Date().toISOString(),
      })),
      questionBreakdown,
    });

    return reportDoc;
  },
};

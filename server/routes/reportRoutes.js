import express from 'express';
import { reportRepo } from '../repositories/reportRepo.js';
import { attemptRepo } from '../repositories/attemptRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';
import { checkSubscriptionActive } from '../services/planService.js';

const router = express.Router();

// Helper to prevent CSV/Spreadsheet Formula Injection (=, +, -, @, \t, \r)
export const sanitizeCsvCell = (value) => {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(escaped)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
};

router.get('/', authenticateToken, requirePermission('report.read'), async (req, res) => {
  const filter = { selfPlay: { $ne: true }, ...scopeFilter(req.scope, 'report') };
  const reports = await reportRepo.findAll(filter);
  return res.json(reports);
});

// GET /api/reports/pending-grading (Attempts containing open-ended / draw / audio / video answers)
router.get('/pending-grading', authenticateToken, requirePermission('grade.manual'), async (req, res) => {
  const attempts = await attemptRepo.findAll({
    orgId: req.scope.orgId,
    needsManualGrading: true,
  });
  return res.json(attempts);
});

// PATCH /api/reports/attempts/:attemptId/grade (Manual grading for open responses)
router.patch(
  '/attempts/:attemptId/grade',
  authenticateToken,
  requirePermission('grade.manual'),
  async (req, res) => {
    const attempt = await attemptRepo.findById(req.params.attemptId);
    if (!attempt) {
      return res.status(404).json({ error: 'Attempt not found' });
    }
    if (!canAccess(req.scope, { orgId: attempt.orgId }, 'course')) {
      return res.status(403).json({ error: 'Forbidden: Attempt outside your institution scope' });
    }

    const { questionId, awardedPoints = 0, isCorrect = true, feedback = '' } = req.body || {};
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }
    const safeAwardedPoints = Math.min(10000, Math.max(0, Math.round(Number(awardedPoints) || 0)));

    const resource = await resourceRepo.findById(attempt.resourceId);
    const questions = resource?.questions || [];

    const nextAnswers = { ...(attempt.answers || {}) };
    if (nextAnswers[questionId]) {
      nextAnswers[questionId] = {
        ...nextAnswers[questionId],
        pointsEarned: safeAwardedPoints,
        isCorrect: Boolean(isCorrect),
        needsManualGrading: false,
        feedback: String(feedback || '').slice(0, 1000),
      };
    }

    const nextManualGrades = {
      ...(attempt.manualGrades || {}),
      [questionId]: {
        awardedPoints: safeAwardedPoints,
        isCorrect: Boolean(isCorrect),
        feedback: String(feedback || '').slice(0, 1000),
        gradedById: req.user.id,
        gradedAt: new Date().toISOString(),
      },
    };

    const answerList = Object.values(nextAnswers);
    const totalScore = answerList.reduce((sum, a) => sum + (Number(a?.pointsEarned) || 0), 0);
    const correctCount = answerList.filter((a) => Boolean(a?.isCorrect)).length;
    const totalQ = questions.length || answerList.length || 1;
    const nextAccuracy = Math.round((correctCount / totalQ) * 100);
    const stillNeedsManual = answerList.some((a) => Boolean(a?.needsManualGrading));

    const updatedAttempt = await attemptRepo.updateById(attempt.id, {
      answers: nextAnswers,
      manualGrades: nextManualGrades,
      score: totalScore,
      accuracyPercent: nextAccuracy,
      needsManualGrading: stillNeedsManual,
      gradedById: req.user.id,
      gradedAt: new Date().toISOString(),
    });

    if (attempt.assignmentId) {
      await assignmentRepo.updateById(attempt.assignmentId, {
        scorePercent: nextAccuracy,
      });
    }

    return res.json({ success: true, attempt: updatedAttempt });
  }
);

router.get('/:id', authenticateToken, requirePermission('report.read'), async (req, res) => {
  const report = await reportRepo.findByIdOrSessionId(req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  if (!canAccess(req.scope, report, 'report')) {
    return res.status(403).json({ error: 'Forbidden: Report belongs to another teacher or institution' });
  }

  const activeSub = await checkSubscriptionActive(req.scope.orgId, {
    requiredFeature: 'allowCsvExport',
  });
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code });
  }
  return res.json(report);
});

const exportCsv = async (req, res) => {
  const report = await reportRepo.findByIdOrSessionId(req.params.id);
  if (!report) return res.status(404).send('Report not found');
  if (!canAccess(req.scope, report, 'report')) {
    return res.status(403).json({ error: 'Forbidden: Report belongs to another teacher or institution' });
  }

  const activeSub = await checkSubscriptionActive(req.scope.orgId, {
    requiredFeature: 'allowCsvExport',
  });
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code });
  }

  const headers = ['Learner Name', 'Email', 'Score', 'Accuracy (%)', 'Status', 'Completed Timestamp'];
  const rows = (report.participants || []).map((p) => [
    sanitizeCsvCell(p.name),
    sanitizeCsvCell(p.email),
    p.score,
    `${p.accuracyPercent}%`,
    sanitizeCsvCell(p.status),
    p.completedAt ? sanitizeCsvCell(p.completedAt) : '"N/A"',
  ]);

  const csvContent = [
    sanitizeCsvCell(`Quizbee Academic Report: ${report.resourceTitle}`),
    `"Generated: ${new Date().toISOString()}"`,
    sanitizeCsvCell(`Session ID: ${report.sessionId}`),
    `"Total Participants: ${report.totalParticipants} | Completion: ${report.completionRate}% | Avg Accuracy: ${report.averageScorePercent}%"`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="Quizbee_Report_${report.sessionId}.csv"`);
  return res.send(csvContent);
};

router.get('/:id/csv', authenticateToken, requirePermission('report.export'), exportCsv);
router.get('/csv/:id', authenticateToken, requirePermission('report.export'), exportCsv);

export default router;

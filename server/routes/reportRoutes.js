import express from 'express';
import { reportRepo } from '../repositories/reportRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';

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

router.get('/:id', authenticateToken, requirePermission('report.read'), async (req, res) => {
  const report = await reportRepo.findByIdOrSessionId(req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  if (!canAccess(req.scope, report, 'report')) {
    return res.status(403).json({ error: 'Forbidden: Report belongs to another tenant or school' });
  }
  return res.json(report);
});

const exportCsv = async (req, res) => {
  const report = await reportRepo.findByIdOrSessionId(req.params.id);
  if (!report) return res.status(404).send('Report not found');
  if (!canAccess(req.scope, report, 'report')) {
    return res.status(403).json({ error: 'Forbidden: Report belongs to another tenant or school' });
  }

  const headers = ['Learner Name', 'Corporate Email', 'Score', 'Accuracy (%)', 'Status', 'Completed Timestamp'];
  const rows = (report.participants || []).map((p) => [
    sanitizeCsvCell(p.name),
    sanitizeCsvCell(p.email),
    p.score,
    `${p.accuracyPercent}%`,
    sanitizeCsvCell(p.status),
    p.completedAt ? sanitizeCsvCell(p.completedAt) : '"N/A"',
  ]);

  const csvContent = [
    sanitizeCsvCell(`Quizbee Enterprise Verified Outcome Report: ${report.resourceTitle}`),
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

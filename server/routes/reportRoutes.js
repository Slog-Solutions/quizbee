import express from 'express';
import { Report } from '../models/Report.js';
import { SEED_REPORTS } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = express.Router();
let inMemoryReports = [...SEED_REPORTS];

// GET /api/reports (RBAC: Admin, Trainer, Manager)
router.get('/', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  if (getDbStatus()) {
    try {
      const dbReports = await Report.find();
      if (dbReports.length > 0) return res.json(dbReports);
    } catch {}
  }
  return res.json(inMemoryReports);
});

// GET /api/reports/:id (RBAC: Admin, Trainer, Manager)
router.get('/:id', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  const report = inMemoryReports.find((r) => r.id === req.params.id || r.sessionId === req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  return res.json(report);
});

// Helper to prevent CSV/Spreadsheet Formula Injection (=, +, -, @, \t, \r)
const sanitizeCsvCell = (value) => {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  if (/^[=+\-@\t\r]/.test(escaped)) {
    return `"'${escaped}"`;
  }
  return `"${escaped}"`;
};

// GET /api/reports/:id/csv & /api/reports/csv/:id (Real downloadable CSV file response - RBAC: Admin, Trainer, Manager)
const exportCsv = (req, res) => {
  const report = inMemoryReports.find((r) => r.id === req.params.id || r.sessionId === req.params.id);
  if (!report) return res.status(404).send('Report not found');

  const headers = ['Learner Name', 'Corporate Email', 'Score', 'Accuracy (%)', 'Status', 'Completed Timestamp'];
  const rows = report.participants.map((p) => [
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

router.get('/:id/csv', authenticateToken, requireRoles('admin', 'trainer', 'manager'), exportCsv);
router.get('/csv/:id', authenticateToken, requireRoles('admin', 'trainer', 'manager'), exportCsv);

export default router;

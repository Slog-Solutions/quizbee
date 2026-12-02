import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter } from '../auth/rbac.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { courseRepo } from '../repositories/courseRepo.js';
import { attemptRepo } from '../repositories/attemptRepo.js';
import { toPublicResource } from '../serializers/resource.js';

const router = express.Router();

// GET /api/learn/dashboard
router.get('/dashboard', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const [allAssignments, publishedResources, courses, myAttempts] = await Promise.all([
    assignmentRepo.findAll({
      $or: [{ assigneeId: req.user.id }, { assigneeEmail: req.user.email }],
    }),
    resourceRepo.findAll({ status: 'published', ...scopeFilter(req.scope, 'resource') }),
    courseRepo.findAll(scopeFilter(req.scope, 'course')),
    attemptRepo.findByUser(req.user.id),
  ]);

  return res.json({
    assignments: allAssignments,
    publishedResources: publishedResources.map((r) => toPublicResource(r, { includeAnswerKey: false })),
    courses,
    attempts: myAttempts,
  });
});

// POST /api/learn/assignments/:id/complete
router.post('/assignments/:id/complete', authenticateToken, async (req, res) => {
  const { scorePercent = 100 } = req.body;
  const asgn = await assignmentRepo.findById(req.params.id);
  if (!asgn) return res.status(404).json({ error: 'Assignment not found' });

  if (asgn.assigneeId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only complete your own assignments' });
  }

  const updated = await assignmentRepo.updateById(asgn.id, {
    status: 'completed',
    scorePercent: Number(scorePercent) || 100,
    completedAt: new Date().toISOString(),
  });

  return res.json({ success: true, assignment: updated });
});

export default router;

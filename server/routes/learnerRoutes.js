import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { store } from '../services/dataStore.js';
import { Assignment } from '../models/Assignment.js';
import { getDbStatus } from '../config/db.js';

const router = express.Router();

// GET /api/learn/dashboard (Authenticated user's own assignments & published courses)
router.get('/dashboard', authenticateToken, (req, res) => {
  const myAssignments = store.assignments.filter(
    (a) => a.assigneeId === req.user.id || a.assigneeEmail === req.user.email
  );
  const publishedResources = store.resources.filter((r) => r.status === 'published');

  return res.json({
    assignments: myAssignments,
    publishedResources,
    courses: store.courses,
  });
});

// POST /api/learn/assignments/:id/complete
router.post('/assignments/:id/complete', authenticateToken, async (req, res) => {
  const { scorePercent = 100 } = req.body;
  const asgn = store.assignments.find((a) => a.id === req.params.id);
  if (!asgn) return res.status(404).json({ error: 'Assignment not found' });

  if (asgn.assigneeId !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only complete your own assignments' });
  }

  asgn.status = 'completed';
  asgn.scorePercent = Number(scorePercent) || 100;
  asgn.completedAt = new Date().toISOString();

  if (getDbStatus()) {
    try {
      await Assignment.findOneAndUpdate({ id: asgn.id }, asgn);
    } catch {}
  }

  return res.json({ success: true, assignment: asgn });
});

export default router;

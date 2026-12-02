import express from 'express';
import { nanoid } from 'nanoid';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { toPublicResource } from '../serializers/resource.js';

const router = express.Router();

const isAuthorRole = (role) => ['admin', 'trainer', 'teacher', 'school_admin', 'district_admin'].includes(role);

// GET /api/resources (Row-level RBAC + answer key serialization)
router.get('/', authenticateToken, async (req, res) => {
  const includeAnswerKey = isAuthorRole(req.user.role);
  const filter = req.user.role === 'learner' || req.user.role === 'student' ? { status: 'published' } : {};
  const list = await resourceRepo.findAll(filter);
  return res.json(list.map((r) => toPublicResource(r, { includeAnswerKey })));
});

// GET /api/resources/:id
router.get('/:id', authenticateToken, async (req, res) => {
  const item = await resourceRepo.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Resource not found' });

  if ((req.user.role === 'learner' || req.user.role === 'student') && item.status !== 'published') {
    return res.status(403).json({ error: 'Forbidden: Draft resources are not accessible to learners' });
  }

  const includeAnswerKey = isAuthorRole(req.user.role);
  return res.json(toPublicResource(item, { includeAnswerKey }));
});

// POST /api/resources (RBAC: Admin & Trainer only)
router.post('/', authenticateToken, requireRoles('admin', 'trainer', 'teacher'), async (req, res) => {
  const created = await resourceRepo.create({
    ...req.body,
    id: `res_${nanoid(8)}`,
    ownerId: req.user.id,
    ownerName: req.user.name,
  });
  return res.status(201).json(created);
});

// PUT /api/resources/:id (RBAC: Admin & Trainer only)
router.put('/:id', authenticateToken, requireRoles('admin', 'trainer', 'teacher'), async (req, res) => {
  const updated = await resourceRepo.updateById(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Resource not found' });
  return res.json(updated);
});

// DELETE /api/resources/:id (RBAC: Admin & Trainer only)
router.delete('/:id', authenticateToken, requireRoles('admin', 'trainer', 'teacher'), async (req, res) => {
  const deleted = await resourceRepo.deleteById(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Resource not found' });
  return res.json({ success: true, message: 'Resource deleted' });
});

export default router;

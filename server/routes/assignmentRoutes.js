import express from 'express';
import { nanoid } from 'nanoid';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { classRepo } from '../repositories/classRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { checkAndConsumeQuota } from '../services/planService.js';

const router = express.Router();

// GET /api/assignments (Scoped by role: admin sees all, teacher sees assignedBy self, learner sees own)
router.get('/', authenticateToken, async (req, res) => {
  const filter = scopeFilter(req.scope, 'assignment');
  const list = await assignmentRepo.findAll(filter);
  return res.json(list);
});

// POST /api/assignments (Create real assignments for a class, learner list, or all learners)
router.post('/', authenticateToken, requirePermission('assignment.assign'), async (req, res) => {
  const {
    resourceId,
    classId,
    courseId,
    assigneeIds,
    dueDate = '2026-12-31',
    mandatory = true,
    passingScorePercent,
  } = req.body || {};

  if (!resourceId) {
    return res.status(400).json({ error: 'resourceId is required' });
  }

  const resource = await resourceRepo.findById(resourceId);
  if (!resource) {
    return res.status(404).json({ error: 'Selected activity resource not found' });
  }
  if (!canAccess(req.scope, resource, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Resource is outside your institution scope' });
  }

  let targetUsers = [];
  let classDoc = null;

  if (classId && classId !== 'all') {
    classDoc = await classRepo.findById(classId);
    if (!classDoc) {
      return res.status(404).json({ error: 'Target class not found' });
    }
    if (!canAccess(req.scope, classDoc, 'class')) {
      return res.status(403).json({ error: 'Forbidden: You do not have access to this class' });
    }
    const rosterIds = (classDoc.roster || []).map((r) => r.userId).filter(Boolean);
    if (rosterIds.length > 0) {
      targetUsers = await userRepo.findAllSafe({ id: { $in: rosterIds }, role: 'learner' });
    }
  } else if (Array.isArray(assigneeIds) && assigneeIds.length > 0) {
    targetUsers = await userRepo.findAllSafe({
      id: { $in: assigneeIds },
      role: 'learner',
      $or: [{ orgId: req.scope.orgId }, { organizationId: req.scope.orgId }],
    });
  } else {
    targetUsers = await userRepo.findAllSafe({
      role: 'learner',
      $or: [{ orgId: req.scope.orgId }, { organizationId: req.scope.orgId }],
    });
  }

  const toCreate = targetUsers.map((learner) => ({
    id: `asgn_${nanoid(8)}`,
    resourceId: resource.id,
    resourceTitle: resource.title,
    resourceType: resource.type || 'quiz',
    assignedById: req.user.id,
    assignedByName: req.user.name,
    department: classDoc?.subject || learner.department || 'General Studies',
    orgId: req.scope.orgId,
    classId: classDoc?.id || undefined,
    className: classDoc?.name || '',
    courseId: courseId || undefined,
    assigneeId: learner.id,
    assigneeName: learner.name,
    assigneeEmail: learner.email || '',
    dueDate: String(dueDate || '2026-12-31'),
    mandatory: Boolean(mandatory),
    passingScorePercent: Number(passingScorePercent ?? resource.passingScorePercent ?? 70),
    status: 'pending',
    scorePercent: 0,
  }));

  const quota = await checkAndConsumeQuota(req.scope.orgId, 'assignments', 1);
  if (!quota.ok) {
    return res.status(quota.status).json({ error: quota.error, code: quota.code, subscription: quota.subscription });
  }

  const created = toCreate.length > 0 ? await assignmentRepo.createMany(toCreate) : [];

  await auditRepo.record({
    event: 'Activity Assigned',
    details: `${req.user.name} assigned "${resource.title}" to ${created.length} learner(s)${classDoc ? ` in ${classDoc.name}` : ''}`,
    actor: req.user.email || req.user.id,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.status(201).json({
    success: true,
    assignedCount: created.length,
    assignments: created,
  });
});

// DELETE /api/assignments/:id
router.delete('/:id', authenticateToken, requirePermission('assignment.assign'), async (req, res) => {
  const existing = await assignmentRepo.findById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Assignment not found' });
  }
  if (req.user.role !== 'admin' && existing.assignedById !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the assigning teacher or admin can delete this assignment' });
  }
  await assignmentRepo.deleteById(existing.id);
  return res.json({ success: true });
});

export default router;

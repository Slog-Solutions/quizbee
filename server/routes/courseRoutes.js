import express from 'express';
import { nanoid } from 'nanoid';
import { courseRepo } from '../repositories/courseRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  requirePermission,
  scopeFilter,
  canAccess,
  resolveTenantPlacement,
  stripProtectedTenantFields,
} from '../auth/rbac.js';
import { checkAndConsumeQuota, checkSubscriptionActive } from '../services/planService.js';

const router = express.Router();

router.get('/', authenticateToken, requirePermission('course.read'), async (req, res) => {
  const courses = await courseRepo.findAll(scopeFilter(req.scope, 'course'));
  return res.json(courses);
});

router.get('/:id', authenticateToken, requirePermission('course.read'), async (req, res) => {
  const course = await courseRepo.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (!canAccess(req.scope, course, 'course')) {
    return res.status(403).json({ error: 'Forbidden: Course outside your institution scope' });
  }
  return res.json(course);
});

router.post('/', authenticateToken, requirePermission('course.manage'), async (req, res) => {
  const placement = resolveTenantPlacement(req.scope, req.body);
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeBody = stripProtectedTenantFields(req.body);
  const quota = await checkAndConsumeQuota(placement.orgId, 'courses', 1, {
    requiredFeature: 'allowCourses',
  });
  if (!quota.ok) {
    return res.status(quota.status).json({ error: quota.error, code: quota.code, subscription: quota.subscription });
  }

  const created = await courseRepo.create({
    ...safeBody,
    id: `course_${nanoid(8)}`,
    ownerId: req.user.id,
    ownerName: req.user.name,
    orgId: placement.orgId,
    organizationId: placement.organizationId,
  });
  return res.status(201).json(created);
});

router.put('/:id', authenticateToken, requirePermission('course.manage'), async (req, res) => {
  const existing = await courseRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  if (!canAccess(req.scope, existing, 'course')) {
    return res.status(403).json({ error: 'Forbidden: Course outside your institution scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId && existing.ownerId !== req.user.id) {
    return res.status(403).json({
      error: 'Forbidden: Only the course creator or an administrator can update this course',
    });
  }

  const placement = resolveTenantPlacement(req.scope, req.body);
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const activeSub = await checkSubscriptionActive(req.scope.orgId, {
    requiredFeature: 'allowCourses',
  });
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({
      error: activeSub.error,
      code: activeSub.code,
      subscription: activeSub.subscription,
    });
  }

  const safeUpdates = stripProtectedTenantFields(req.body);
  const updated = await courseRepo.updateById(req.params.id, safeUpdates);
  return res.json(updated);
});

export default router;

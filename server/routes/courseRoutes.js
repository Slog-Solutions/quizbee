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

const router = express.Router();

router.get('/', authenticateToken, requirePermission('course.read'), async (req, res) => {
  const courses = await courseRepo.findAll(scopeFilter(req.scope, 'course'));
  return res.json(courses);
});

router.get('/:id', authenticateToken, requirePermission('course.read'), async (req, res) => {
  const course = await courseRepo.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  if (!canAccess(req.scope, course, 'course')) {
    return res.status(403).json({ error: 'Forbidden: Course outside your scope' });
  }
  return res.json(course);
});

router.post('/', authenticateToken, requirePermission('course.manage'), async (req, res) => {
  const placement = resolveTenantPlacement(req.scope, req.body);
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeBody = stripProtectedTenantFields(req.body);
  const created = await courseRepo.create({
    ...safeBody,
    id: `course_${nanoid(8)}`,
    orgId: placement.orgId,
    organizationId: placement.organizationId,
    schoolId: placement.schoolId,
    districtId: placement.districtId,
  });
  return res.status(201).json(created);
});

router.put('/:id', authenticateToken, requirePermission('course.manage'), async (req, res) => {
  const existing = await courseRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  if (!canAccess(req.scope, existing, 'course')) {
    return res.status(403).json({ error: 'Forbidden: Course outside your scope' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body);
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeUpdates = stripProtectedTenantFields(req.body);
  const updated = await courseRepo.updateById(req.params.id, safeUpdates);
  return res.json(updated);
});

export default router;

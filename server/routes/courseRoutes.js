import express from 'express';
import { nanoid } from 'nanoid';
import { courseRepo } from '../repositories/courseRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';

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
  const created = await courseRepo.create({
    ...req.body,
    id: `course_${nanoid(8)}`,
    orgId: req.scope.orgId,
    organizationId: req.scope.orgId,
    schoolId: req.scope.schoolIds?.[0] || req.body.schoolId,
    districtId: req.scope.districtId || req.body.districtId,
  });
  return res.status(201).json(created);
});

router.put('/:id', authenticateToken, requirePermission('course.manage'), async (req, res) => {
  const existing = await courseRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Course not found' });
  if (!canAccess(req.scope, existing, 'course')) {
    return res.status(403).json({ error: 'Forbidden: Course outside your scope' });
  }
  const updated = await courseRepo.updateById(req.params.id, req.body);
  return res.json(updated);
});

export default router;

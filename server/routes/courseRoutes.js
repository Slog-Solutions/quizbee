import express from 'express';
import { nanoid } from 'nanoid';
import { courseRepo } from '../repositories/courseRepo.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  const courses = await courseRepo.findAll();
  return res.json(courses);
});

router.get('/:id', authenticateToken, async (req, res) => {
  const course = await courseRepo.findById(req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  return res.json(course);
});

router.post('/', authenticateToken, requireRoles('admin', 'trainer', 'teacher'), async (req, res) => {
  const created = await courseRepo.create({
    ...req.body,
    id: `course_${nanoid(8)}`,
  });
  return res.status(201).json(created);
});

router.put('/:id', authenticateToken, requireRoles('admin', 'trainer', 'teacher'), async (req, res) => {
  const updated = await courseRepo.updateById(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Course not found' });
  return res.json(updated);
});

export default router;

import express from 'express';
import { Course } from '../models/Course.js';
import { SEED_COURSES } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = express.Router();
let inMemoryCourses = [...SEED_COURSES];

// GET /api/courses (Authenticated users)
router.get('/', authenticateToken, async (req, res) => {
  if (getDbStatus()) {
    try {
      const dbCourses = await Course.find();
      if (dbCourses.length > 0) return res.json(dbCourses);
    } catch {}
  }
  return res.json(inMemoryCourses);
});

// GET /api/courses/:id (Authenticated users)
router.get('/:id', authenticateToken, async (req, res) => {
  const course = inMemoryCourses.find((c) => c.id === req.params.id);
  if (!course) return res.status(404).json({ error: 'Course not found' });
  return res.json(course);
});

// POST /api/courses (RBAC: Admin & Trainer only)
router.post('/', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const newCourse = {
    ...req.body,
    id: 'course_' + Math.random().toString(36).substring(2, 9),
    ownerId: req.user.id,
    ownerName: req.user.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  inMemoryCourses.unshift(newCourse);

  if (getDbStatus()) {
    try {
      await Course.create(newCourse);
    } catch {}
  }

  return res.status(201).json(newCourse);
});

// PUT /api/courses/:id (RBAC: Admin & Trainer only)
router.put('/:id', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const idx = inMemoryCourses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found' });

  inMemoryCourses[idx] = {
    ...inMemoryCourses[idx],
    ...req.body,
    updatedAt: new Date().toISOString(),
  };

  if (getDbStatus()) {
    try {
      await Course.findOneAndUpdate({ id: req.params.id }, req.body);
    } catch {}
  }

  return res.json(inMemoryCourses[idx]);
});

export default router;

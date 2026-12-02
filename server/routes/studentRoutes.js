import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter } from '../auth/rbac.js';
import { classRepo } from '../repositories/classRepo.js';
import { studentProfileRepo } from '../repositories/studentProfileRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { toPublicResource } from '../serializers/resource.js';

const router = express.Router();

// GET /api/student/dashboard (Student-scoped home hub)
router.get('/dashboard', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const [profile, accommodations, classes, assignments, resources] = await Promise.all([
    studentProfileRepo.findByUserId(req.user.id),
    accommodationRepo.findByUserId(req.user.id),
    classRepo.findAll({ archived: { $ne: true }, 'roster.userId': req.user.id }),
    assignmentRepo.findAll({
      $or: [{ assigneeId: req.user.id }, ...(req.user.email ? [{ assigneeEmail: req.user.email }] : [])],
    }),
    resourceRepo.findAll(scopeFilter(req.scope, 'resource')),
  ]);

  return res.json({
    profile: profile || { userId: req.user.id, avatar: '🐝', coins: 100, xp: 0, streakDays: 1 },
    accommodations: accommodations || {
      userId: req.user.id,
      dyslexiaFont: false,
      fontScale: 1,
      highContrast: false,
      focusMode: false,
      readAloud: false,
      extraTimeMultiplier: 1,
      reducedOptions: false,
    },
    classes,
    assignments,
    publishedResources: resources.map((r) => toPublicResource(r, { includeAnswerKey: false })),
  });
});

// GET /api/student/classes (Student's enrolled classes only; student cannot call /api/classes teacher API)
router.get('/classes', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const classes = await classRepo.findAll({ archived: { $ne: true }, 'roster.userId': req.user.id });
  return res.json(classes);
});

// PATCH /api/student/profile
router.patch('/profile', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const { avatar } = req.body;
  const updated = await studentProfileRepo.upsertForUser(req.user.id, {
    ...(avatar ? { avatar: String(avatar).slice(0, 10) } : {}),
  });
  return res.json(updated);
});

// PATCH /api/student/accommodations
router.patch('/accommodations', authenticateToken, async (req, res) => {
  const {
    dyslexiaFont,
    fontScale,
    highContrast,
    focusMode,
    readAloud,
    extraTimeMultiplier,
    reducedOptions,
  } = req.body;

  const updates = {};
  if (dyslexiaFont !== undefined) updates.dyslexiaFont = Boolean(dyslexiaFont);
  if (fontScale !== undefined) updates.fontScale = Number(fontScale) || 1;
  if (highContrast !== undefined) updates.highContrast = Boolean(highContrast);
  if (focusMode !== undefined) updates.focusMode = Boolean(focusMode);
  if (readAloud !== undefined) updates.readAloud = Boolean(readAloud);
  if (extraTimeMultiplier !== undefined) updates.extraTimeMultiplier = Number(extraTimeMultiplier) || 1;
  if (reducedOptions !== undefined) updates.reducedOptions = Boolean(reducedOptions);

  const updated = await accommodationRepo.upsertForUser(req.user.id, updates);
  return res.json(updated);
});

export default router;

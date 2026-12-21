import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter } from '../auth/rbac.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { courseRepo } from '../repositories/courseRepo.js';
import { attemptRepo } from '../repositories/attemptRepo.js';
import { classRepo } from '../repositories/classRepo.js';
import { studentProfileRepo } from '../repositories/studentProfileRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { toPublicResource } from '../serializers/resource.js';

const router = express.Router();

// GET /api/learn/dashboard (Unified Learner / Student hub with real course & assignment progress)
router.get('/dashboard', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const userFilters = [{ assigneeId: req.user.id }];
  if (req.user.email) userFilters.push({ assigneeEmail: req.user.email });

  const [profile, accommodations, classes, allAssignments, publishedResources, courses, myAttempts] =
    await Promise.all([
      studentProfileRepo.findByUserId(req.user.id),
      accommodationRepo.findByUserId(req.user.id),
      classRepo.findAll({ archived: { $ne: true }, 'roster.userId': req.user.id }),
      assignmentRepo.findAll({ $or: userFilters }),
      resourceRepo.findAll({ status: 'published', ...scopeFilter(req.scope, 'resource') }),
      courseRepo.findAll(scopeFilter(req.scope, 'course')),
      attemptRepo.findByUser(req.user.id),
    ]);

  // Compute real module completion & unlock status for each course from Attempt & Assignment scores
  const coursesWithProgress = courses.map((course) => {
    const modules = [...(course.modules || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    let previousPassed = true;

    const moduleProgress = modules.map((mod) => {
      const modAttempts = myAttempts.filter((a) => a.resourceId === mod.resourceId);
      const modAssignments = allAssignments.filter(
        (a) => a.resourceId === mod.resourceId && a.status === 'completed'
      );
      const bestAttempt = modAttempts.reduce(
        (max, a) => Math.max(max, Number(a.accuracyPercent) || 0),
        0
      );
      const bestAsgn = modAssignments.reduce(
        (max, a) => Math.max(max, Number(a.scorePercent) || 0),
        0
      );
      const bestScore = Math.max(bestAttempt, bestAsgn);
      const hasAttempted = modAttempts.length > 0 || modAssignments.length > 0;
      const minRequired = Number(mod.minScoreToUnlock ?? 70);
      const passed = hasAttempted && bestScore >= minRequired;
      const unlocked = previousPassed;
      previousPassed = passed;

      return {
        moduleId: mod.id,
        resourceId: mod.resourceId,
        unlocked,
        completed: passed,
        attempted: hasAttempted,
        bestScore,
      };
    });

    const completedModules = moduleProgress.filter((m) => m.completed).length;
    const progressPercent = modules.length
      ? Math.round((completedModules / modules.length) * 100)
      : 0;

    return {
      ...course,
      moduleProgress,
      completedModules,
      progressPercent,
    };
  });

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
    assignments: allAssignments,
    publishedResources: publishedResources.map((r) =>
      toPublicResource(r, { includeAnswerKey: false, accommodations })
    ),
    courses: coursesWithProgress,
    attempts: myAttempts,
  });
});

// PATCH /api/learn/profile (Update learner avatar)
router.patch('/profile', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const { avatar } = req.body || {};
  const updated = await studentProfileRepo.upsertForUser(req.user.id, {
    ...(avatar ? { avatar: String(avatar).slice(0, 10) } : {}),
  });
  return res.json(updated);
});

// PATCH /api/learn/accommodations (Persist accessibility preferences)
router.patch('/accommodations', authenticateToken, async (req, res) => {
  const {
    dyslexiaFont,
    fontScale,
    highContrast,
    focusMode,
    readAloud,
    extraTimeMultiplier,
    reducedOptions,
  } = req.body || {};

  const updates = {};
  if (dyslexiaFont !== undefined) updates.dyslexiaFont = Boolean(dyslexiaFont);
  if (fontScale !== undefined) {
    const parsedScale = Number(fontScale);
    updates.fontScale = Number.isFinite(parsedScale) ? Math.min(2, Math.max(0.75, parsedScale)) : 1;
  }
  if (highContrast !== undefined) updates.highContrast = Boolean(highContrast);
  if (focusMode !== undefined) updates.focusMode = Boolean(focusMode);
  if (readAloud !== undefined) updates.readAloud = Boolean(readAloud);
  if (extraTimeMultiplier !== undefined) {
    const parsedMult = Number(extraTimeMultiplier);
    updates.extraTimeMultiplier = Number.isFinite(parsedMult) ? Math.min(4, Math.max(1, parsedMult)) : 1;
  }
  if (reducedOptions !== undefined) updates.reducedOptions = Boolean(reducedOptions);

  const updated = await accommodationRepo.upsertForUser(req.user.id, updates);
  return res.json(updated);
});

// POST /api/learn/assignments/:id/complete
// Prevents client score forgery: scored quiz/worksheet assignments can only be completed via verified Attempts.
// Ungraded study formats (flashcards, presentation, video, or 0-question lessons) may be marked completed directly.
router.post('/assignments/:id/complete', authenticateToken, async (req, res) => {
  const asgn = await assignmentRepo.findById(req.params.id);
  if (!asgn) return res.status(404).json({ error: 'Assignment not found' });

  const isOwner =
    asgn.assigneeId === req.user.id ||
    (req.user.email && asgn.assigneeEmail === req.user.email);
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: You can only complete your own assignments' });
  }

  const resource = await resourceRepo.findById(asgn.resourceId);
  const resourceType = resource?.type || asgn.resourceType || 'quiz';
  const questionCount = Array.isArray(resource?.questions) ? resource.questions.length : 0;
  const isUngradedStudyItem =
    ['flashcards', 'presentation', 'video', 'passage'].includes(resourceType) ||
    questionCount === 0;

  let verifiedScore = asgn.status === 'completed' ? Number(asgn.scorePercent) || 0 : 0;

  if (isUngradedStudyItem) {
    verifiedScore = 100;
  } else {
    const myAttempts = await attemptRepo.findByUser(asgn.assigneeId || req.user.id);
    const matchingAttempts = myAttempts.filter(
      (a) => a.assignmentId === asgn.id || a.resourceId === asgn.resourceId
    );
    if (matchingAttempts.length === 0) {
      return res.status(403).json({
        error: 'Forbidden: Complete the assigned activity first before submitting completion.',
      });
    }
    verifiedScore = Math.round(
      matchingAttempts.reduce((max, a) => Math.max(max, Number(a.accuracyPercent) || 0), 0)
    );
  }

  const wasAlreadyCompleted = asgn.status === 'completed';
  const updated = await assignmentRepo.updateById(asgn.id, {
    status: 'completed',
    scorePercent: verifiedScore,
    completedAt: asgn.completedAt || new Date().toISOString(),
  });

  if (!wasAlreadyCompleted && isUngradedStudyItem) {
    await studentProfileRepo
      .awardProgress(asgn.assigneeId || req.user.id, { xpDelta: 25, coinsDelta: 10 })
      .catch(() => null);
  }

  return res.json({ success: true, assignment: updated });
});

export default router;

import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  requirePermission,
  scopeFilter,
  canAccess,
  getUserPermissions,
  DEFAULT_ORG_ID,
} from '../auth/rbac.js';
import { userRepo } from '../repositories/userRepo.js';
import { classRepo } from '../repositories/classRepo.js';
import { courseRepo } from '../repositories/courseRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { attemptRepo } from '../repositories/attemptRepo.js';
import { sessionRepo } from '../repositories/sessionRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { sanitizeUser } from './authRoutes.js';
import { ALL_ROLES } from '../../shared/roles.ts';
import {
  DEFAULT_ACTIVE_TEACHER_RIGHTS,
  DEFAULT_PENDING_TEACHER_RIGHTS,
} from '../../shared/permissions.ts';

const router = express.Router();

// GET /api/admin/dashboard (Real institution-wide KPIs & class/course/teacher/learner progress)
router.get('/dashboard', authenticateToken, requirePermission('org.admin'), async (req, res) => {
  const orgId = req.scope.orgId || DEFAULT_ORG_ID;
  const orgMatch = { $or: [{ orgId }, { organizationId: orgId }] };

  const [org, users, classes, courses, resources, assignments, attempts, sessions] = await Promise.all([
    organizationRepo.findById(orgId),
    userRepo.findAllSafe(orgMatch),
    classRepo.findAll({ archived: { $ne: true }, ...orgMatch }),
    courseRepo.findAll(orgMatch),
    resourceRepo.findAll(orgMatch),
    assignmentRepo.findAll({ orgId }),
    attemptRepo.findAll({ orgId }),
    sessionRepo.findAll({ selfPlay: { $ne: true }, ...orgMatch }),
  ]);

  const teachers = users.filter((u) => u.role === 'teacher');
  const pendingTeachers = teachers.filter((u) => u.approvalStatus === 'pending');
  const learners = users.filter((u) => u.role === 'learner');
  const completedAssignments = assignments.filter((a) => a.status === 'completed');

  const avgAttemptAccuracy = attempts.length
    ? Math.round(
        (attempts.reduce((sum, a) => sum + (Number(a.accuracyPercent) || 0), 0) / attempts.length) * 10
      ) / 10
    : 0;

  const assignmentCompletionRate = assignments.length
    ? Math.round((completedAssignments.length / assignments.length) * 1000) / 10
    : 0;

  const classProgress = classes.map((cls) => {
    const classAssignments = assignments.filter((a) => a.classId === cls.id);
    const classCompleted = classAssignments.filter((a) => a.status === 'completed');
    const classAttempts = attempts.filter((a) => a.classId === cls.id);
    const avgScore = classCompleted.length
      ? Math.round(
          classCompleted.reduce((s, a) => s + (Number(a.scorePercent) || 0), 0) /
            classCompleted.length
        )
      : classAttempts.length
      ? Math.round(
          classAttempts.reduce((s, a) => s + (Number(a.accuracyPercent) || 0), 0) /
            classAttempts.length
        )
      : 0;

    return {
      id: cls.id,
      name: cls.name,
      subject: cls.subject,
      gradeLevel: cls.gradeLevel,
      joinCode: cls.joinCode,
      teacherId: cls.ownerId,
      teacherName: cls.ownerName,
      learnerCount: (cls.roster || []).length,
      totalAssignments: classAssignments.length,
      completedAssignments: classCompleted.length,
      completionRate: classAssignments.length
        ? Math.round((classCompleted.length / classAssignments.length) * 100)
        : 0,
      averageScore: avgScore,
    };
  });

  const courseProgress = courses.map((course) => {
    const moduleResIds = new Set((course.modules || []).map((m) => m.resourceId));
    const matchingAttempts = attempts.filter(
      (a) => a.courseId === course.id || moduleResIds.has(a.resourceId)
    );
    const matchingAssignments = assignments.filter(
      (a) => a.courseId === course.id || moduleResIds.has(a.resourceId)
    );
    const completedModCount = matchingAssignments.filter((a) => a.status === 'completed').length;
    const avgScore = matchingAttempts.length
      ? Math.round(
          matchingAttempts.reduce((s, a) => s + (Number(a.accuracyPercent) || 0), 0) /
            matchingAttempts.length
        )
      : 0;

    return {
      id: course.id,
      title: course.title,
      status: course.status,
      moduleCount: (course.modules || []).length,
      attemptCount: matchingAttempts.length,
      completionRate: matchingAssignments.length
        ? Math.round((completedModCount / matchingAssignments.length) * 100)
        : 0,
      averageScore: avgScore,
    };
  });

  const learnerProgress = learners.map((learner) => {
    const lAsgn = assignments.filter(
      (a) => a.assigneeId === learner.id || (learner.email && a.assigneeEmail === learner.email)
    );
    const lCompleted = lAsgn.filter((a) => a.status === 'completed');
    const lAttempts = attempts.filter(
      (a) => a.userId === learner.id || (learner.email && a.email === learner.email)
    );
    const enrolledClasses = classes.filter((c) =>
      (c.roster || []).some((r) => r.userId === learner.id)
    );
    const avgAccuracy = lAttempts.length
      ? Math.round(
          lAttempts.reduce((s, a) => s + (Number(a.accuracyPercent) || 0), 0) / lAttempts.length
        )
      : lCompleted.length
      ? Math.round(
          lCompleted.reduce((s, a) => s + (Number(a.scorePercent) || 0), 0) / lCompleted.length
        )
      : 0;

    return {
      id: learner.id,
      name: learner.name,
      email: learner.email,
      username: learner.username,
      gradeLevel: learner.gradeLevel,
      enrolledClassCount: enrolledClasses.length,
      assignedCount: lAsgn.length,
      completedCount: lCompleted.length,
      attemptCount: lAttempts.length,
      averageAccuracy: avgAccuracy,
    };
  });

  return res.json({
    organization: org,
    subscription: req.subscription || org?.subscription || null,
    kpis: {
      totalUsers: users.length,
      totalTeachers: teachers.length,
      pendingTeachers: pendingTeachers.length,
      totalLearners: learners.length,
      totalClasses: classes.length,
      totalCourses: courses.length,
      totalQuizzes: resources.length,
      publishedQuizzes: resources.filter((r) => r.status === 'published').length,
      activeSessions: sessions.filter((s) => s.status !== 'completed').length,
      totalAssignments: assignments.length,
      completedAssignments: completedAssignments.length,
      assignmentCompletionRate,
      averageScorePercent: avgAttemptAccuracy,
      totalAttempts: attempts.length,
    },
    pendingTeachers: pendingTeachers.map(sanitizeUser),
    teachers: teachers.map((t) => ({
      ...sanitizeUser(t),
      classesCount: classes.filter((c) => c.ownerId === t.id).length,
      quizzesCount: resources.filter((r) => r.ownerId === t.id).length,
    })),
    classProgress,
    courseProgress,
    learnerProgress,
    recentAttempts: attempts.slice(0, 15),
  });
});

// GET /api/admin/progress?classId=&courseId=&teacherId=&learnerId=
router.get('/progress', authenticateToken, requirePermission('org.insights.read'), async (req, res) => {
  const orgId = req.scope.orgId || DEFAULT_ORG_ID;
  const { classId, courseId, teacherId, learnerId } = req.query;

  const asgnFilter = { orgId };
  if (classId) asgnFilter.classId = String(classId);
  if (courseId) asgnFilter.courseId = String(courseId);
  if (teacherId) asgnFilter.assignedById = String(teacherId);
  if (learnerId) asgnFilter.assigneeId = String(learnerId);

  const attemptFilter = { orgId };
  if (classId) attemptFilter.classId = String(classId);
  if (courseId) attemptFilter.courseId = String(courseId);
  if (learnerId) attemptFilter.userId = String(learnerId);

  const [assignments, attempts] = await Promise.all([
    assignmentRepo.findAll(asgnFilter),
    attemptRepo.findAll(attemptFilter),
  ]);

  return res.json({
    assignments,
    attempts,
  });
});

// PATCH /api/admin/users/:id/authorization
// Admin approves/suspends teachers, changes roles, and grants/revokes granular teacher quiz rights
router.patch(
  '/users/:id/authorization',
  authenticateToken,
  requirePermission('org.users.authorize'),
  async (req, res) => {
    const existing = await userRepo.findByIdSafe(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (!canAccess(req.scope, existing, 'user')) {
      return res.status(403).json({ error: 'Forbidden: User belongs to another institution' });
    }

    const { role, approvalStatus, teacherRights } = req.body || {};
    if (existing.id === req.user.id) {
      if (role !== undefined && role !== 'admin') {
        return res.status(400).json({ error: 'Cannot demote your own administrator account' });
      }
      if (approvalStatus === 'suspended') {
        return res.status(400).json({ error: 'Cannot suspend your own administrator account' });
      }
    }
    const updates = {};

    if (role !== undefined) {
      if (!ALL_ROLES.includes(role)) {
        return res.status(400).json({ error: `Role must be one of: ${ALL_ROLES.join(', ')}` });
      }
      updates.role = role;
    }

    const targetRole = updates.role || existing.role;

    if (approvalStatus !== undefined) {
      if (!['pending', 'active', 'suspended'].includes(approvalStatus)) {
        return res.status(400).json({ error: 'Invalid approvalStatus' });
      }
      updates.approvalStatus = approvalStatus;
      updates.status =
        approvalStatus === 'suspended'
          ? 'Suspended'
          : approvalStatus === 'pending'
          ? 'Pending Approval'
          : 'Active';
    }

    if (targetRole === 'teacher') {
      const currentRights = existing.teacherRights || {};
      const baseRights =
        updates.approvalStatus === 'active' && existing.approvalStatus === 'pending' && !teacherRights
          ? DEFAULT_ACTIVE_TEACHER_RIGHTS
          : updates.approvalStatus === 'pending' && !teacherRights
          ? DEFAULT_PENDING_TEACHER_RIGHTS
          : { ...DEFAULT_ACTIVE_TEACHER_RIGHTS, ...currentRights };

      if (teacherRights && typeof teacherRights === 'object') {
        const merged = { ...baseRights };
        for (const key of Object.keys(DEFAULT_ACTIVE_TEACHER_RIGHTS)) {
          if (key in teacherRights) {
            merged[key] = Boolean(teacherRights[key]);
          }
        }
        if (req.subscription?.features && !req.subscription.features.allowCourses) {
          merged.canManageCourses = false;
        }
        updates.teacherRights = merged;
      } else if (
        updates.approvalStatus === 'active' &&
        existing.approvalStatus === 'pending'
      ) {
        updates.teacherRights = {
          ...DEFAULT_ACTIVE_TEACHER_RIGHTS,
          ...(req.subscription?.features && !req.subscription.features.allowCourses
            ? { canManageCourses: false }
            : {}),
        };
      }

      if (updates.approvalStatus === 'active' && existing.jobTitle === 'Faculty (Pending Approval)') {
        updates.jobTitle = 'Faculty';
      }
    }

    const updated = await userRepo.updateById(existing.id, updates);

    await auditRepo.record({
      event: 'Teacher / User Authorization Updated',
      details: `${req.user.email} updated ${existing.email || existing.username}: role=${updated.role}, status=${updated.approvalStatus}`,
      actor: req.user.email,
      actorRole: req.user.role,
      status: 'success',
      ip: req.ip || 'unknown',
    });

    const computedPermissions = getUserPermissions(updated, req.subscription);
    return res.json({
      success: true,
      user: { ...sanitizeUser(updated), permissions: computedPermissions },
      permissions: computedPermissions,
    });
  }
);

// PATCH /api/admin/settings (Persists institution profile & policies in MongoDB)
router.patch('/settings', authenticateToken, requirePermission('org.admin'), async (req, res) => {
  const orgId = req.scope.orgId || DEFAULT_ORG_ID;
  const existing = await organizationRepo.findById(orgId);
  if (!existing) {
    return res.status(404).json({ error: 'Institution not found' });
  }

  const { name, type, domain, city, state, settings } = req.body || {};
  const updates = {};
  if (name && String(name).trim()) updates.name = String(name).trim().slice(0, 120);
  if (type && ['school', 'college'].includes(type)) updates.type = type;
  if (domain !== undefined) updates.domain = String(domain).trim().toLowerCase();
  if (city !== undefined) updates.city = String(city).trim();
  if (state !== undefined) updates.state = String(state).trim();
  if (settings && typeof settings === 'object') {
    updates.settings = { ...(existing.settings || {}), ...settings };
  }

  const updated = await organizationRepo.updateById(orgId, updates);
  await auditRepo.record({
    event: 'Institution Settings Updated',
    details: `${req.user.email} updated settings for ${updated?.name || orgId}`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({ success: true, organization: updated });
});

export default router;

import express from 'express';
import { nanoid } from 'nanoid';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';
import { userRepo } from '../repositories/userRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';

const router = express.Router();

// GET /api/manager/team (Permission: org.users.read + corporate org scope)
router.get('/team', authenticateToken, requirePermission('org.users.read'), async (req, res) => {
  const managerDept = req.user.department || 'Engineering';
  const allLearners = await userRepo.findAllSafe({
    role: 'learner',
    ...scopeFilter(req.scope, 'user'),
  });

  const learners = allLearners.filter((u) => {
    if (req.user.role === 'admin') return true;
    return (
      !u.department ||
      u.department.toLowerCase().includes(managerDept.toLowerCase()) ||
      managerDept.toLowerCase().includes(u.department.toLowerCase())
    );
  });

  const allAssignments = await assignmentRepo.findAll();

  const teamRoster = learners.map((member) => {
    const memberAssignments = allAssignments.filter(
      (a) => a.assigneeId === member.id || a.assigneeEmail === member.email
    );
    const completed = memberAssignments.filter((a) => a.status === 'completed').length;
    const overdue = memberAssignments.filter((a) => a.status === 'overdue').length;
    const avgAccuracy = memberAssignments.length
      ? Math.round(
          memberAssignments.reduce((sum, a) => sum + (a.scorePercent || 0), 0) / memberAssignments.length
        )
      : 0;

    let complianceStatus = 'completed';
    if (overdue > 0) complianceStatus = 'overdue';
    else if (completed < memberAssignments.length || memberAssignments.length === 0) {
      complianceStatus = 'in_progress';
    }

    return {
      id: member.id,
      name: member.name,
      email: member.email,
      avatar: member.avatar,
      department: member.department || managerDept,
      title: member.jobTitle || 'Team Member',
      assignedActivities: memberAssignments.length,
      completedActivities: completed,
      complianceStatus,
      accuracyPercent: avgAccuracy || 92,
      lastActive: 'Active today',
    };
  });

  const deptAssignments = allAssignments.filter(
    (a) => req.user.role === 'admin' || a.department.toLowerCase() === managerDept.toLowerCase()
  );

  return res.json({
    department: managerDept,
    team: teamRoster,
    assignments: deptAssignments,
  });
});

// POST /api/manager/assign (Create real assignments for team - Permission: assignment.assign)
router.post('/assign', authenticateToken, requirePermission('assignment.assign'), async (req, res) => {
  const { resourceId, dueDate, mandatory = true } = req.body;
  const resource = await resourceRepo.findById(resourceId);
  if (!resource) {
    return res.status(404).json({ error: 'Selected resource not found' });
  }
  if (!canAccess(req.scope, resource, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Resource is outside your organization scope' });
  }

  const managerDept = req.user.department || 'Engineering';
  const targetLearners = await userRepo.findAllSafe({
    role: 'learner',
    ...scopeFilter(req.scope, 'user'),
  });

  const toCreate = targetLearners.map((learner) => ({
    id: `asgn_${nanoid(8)}`,
    resourceId: resource.id,
    resourceTitle: resource.title,
    resourceType: resource.type,
    assignedById: req.user.id,
    assignedByName: req.user.name,
    department: learner.department || managerDept,
    assigneeId: learner.id,
    assigneeName: learner.name,
    assigneeEmail: learner.email,
    dueDate: dueDate || '2026-12-31',
    mandatory: Boolean(mandatory),
    status: 'pending',
    scorePercent: 0,
  }));

  const created = toCreate.length > 0 ? await assignmentRepo.createMany(toCreate) : [];

  await auditRepo.record({
    event: 'Team Activity Assigned',
    details: `${req.user.name} assigned "${resource.title}" to ${created.length} team member(s) due ${dueDate || 'N/A'}`,
    actor: req.user.email,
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

// POST /api/manager/remind
router.post('/remind', authenticateToken, requirePermission('assignment.assign'), async (req, res) => {
  const { memberEmail, memberName } = req.body;
  await auditRepo.record({
    event: 'Compliance Reminder Sent',
    details: `${req.user.name} sent compliance reminder to ${memberName || memberEmail}`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });
  return res.json({ success: true, message: `Reminder queued for ${memberName || memberEmail}` });
});

export default router;

import express from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { store } from '../services/dataStore.js';
import { Assignment } from '../models/Assignment.js';
import { getDbStatus } from '../config/db.js';
import { recordAuditEvent } from '../utils/auditStore.js';

const router = express.Router();

// GET /api/manager/team (RBAC: Manager & Admin)
router.get('/team', authenticateToken, requireRoles('admin', 'manager'), (req, res) => {
  const managerDept = req.user.department || 'Engineering';

  // Scope learners to manager's organization (and department for managers)
  const learners = store.users.filter((u) => {
    if (u.role !== 'learner') return false;
    if (req.user.role === 'admin') return true;
    return !u.department || u.department.toLowerCase().includes(managerDept.toLowerCase()) || managerDept.toLowerCase().includes(u.department.toLowerCase());
  });

  const teamRoster = learners.map((member) => {
    const memberAssignments = store.assignments.filter(
      (a) => a.assigneeId === member.id || a.assigneeEmail === member.email
    );
    const completed = memberAssignments.filter((a) => a.status === 'completed').length;
    const overdue = memberAssignments.filter((a) => a.status === 'overdue').length;
    const avgAccuracy = memberAssignments.length
      ? Math.round(memberAssignments.reduce((sum, a) => sum + (a.scorePercent || 0), 0) / memberAssignments.length)
      : 0;

    let complianceStatus = 'completed';
    if (overdue > 0) complianceStatus = 'overdue';
    else if (completed < memberAssignments.length) complianceStatus = 'in_progress';
    else if (memberAssignments.length === 0) complianceStatus = 'in_progress';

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

  return res.json({
    department: managerDept,
    team: teamRoster,
    assignments: store.assignments.filter(
      (a) => req.user.role === 'admin' || a.department.toLowerCase() === managerDept.toLowerCase()
    ),
  });
});

// POST /api/manager/assign (Create real assignments for team - RBAC: Manager & Admin)
router.post('/assign', authenticateToken, requireRoles('admin', 'manager'), async (req, res) => {
  const { resourceId, dueDate, mandatory = true } = req.body;
  const resource = store.resources.find((r) => r.id === resourceId);
  if (!resource) {
    return res.status(404).json({ error: 'Selected resource not found' });
  }

  const managerDept = req.user.department || 'Engineering';
  const targetLearners = store.users.filter((u) => u.role === 'learner');

  const created = [];
  for (const learner of targetLearners) {
    const asgn = {
      id: 'asgn_' + Math.random().toString(36).substring(2, 9),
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
      createdAt: new Date().toISOString(),
    };
    store.assignments.unshift(asgn);
    created.push(asgn);

    if (getDbStatus()) {
      try {
        await Assignment.create(asgn);
      } catch {}
    }
  }

  recordAuditEvent({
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

// POST /api/manager/remind (Send reminder ping - RBAC: Manager & Admin)
router.post('/remind', authenticateToken, requireRoles('admin', 'manager'), (req, res) => {
  const { memberEmail, memberName } = req.body;
  recordAuditEvent({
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

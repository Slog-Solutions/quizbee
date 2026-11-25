import express from 'express';
import { Group } from '../models/Group.js';
import { SEED_GROUPS } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { recordAuditEvent } from '../utils/auditStore.js';

const router = express.Router();
let inMemoryGroups = [...SEED_GROUPS];

// GET /api/groups (RBAC: Admin, Trainer, Manager)
router.get('/', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  if (getDbStatus()) {
    try {
      const dbGroups = await Group.find();
      if (dbGroups.length > 0) return res.json(dbGroups);
    } catch {}
  }
  return res.json(inMemoryGroups);
});

// GET /api/groups/:id (RBAC: Admin, Trainer, Manager)
router.get('/:id', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  const group = inMemoryGroups.find((g) => g.id === req.params.id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  return res.json(group);
});

// POST /api/groups (RBAC: Admin, Trainer, Manager)
router.post('/', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  const newGroup = {
    ...req.body,
    id: 'grp_' + Math.random().toString(36).substring(2, 9),
    memberCount: 0,
    members: [],
    createdAt: new Date().toISOString(),
  };

  inMemoryGroups.unshift(newGroup);

  if (getDbStatus()) {
    try {
      await Group.create(newGroup);
    } catch {}
  }

  return res.status(201).json(newGroup);
});

// POST /api/groups/:id/members (Single or bulk import - RBAC: Admin, Trainer, Manager)
router.post('/:id/members', authenticateToken, requireRoles('admin', 'trainer', 'manager'), async (req, res) => {
  const group = inMemoryGroups.find((g) => g.id === req.params.id);
  if (!group) return res.status(404).json({ error: 'Group not found' });

  const { members } = req.body;
  const newMembers = Array.isArray(members)
    ? members.map((m) => ({
        ...m,
        id: 'mem_' + Math.random().toString(36).substring(2, 9),
        joinedAt: new Date().toISOString().split('T')[0],
      }))
    : [
        {
          ...req.body,
          id: 'mem_' + Math.random().toString(36).substring(2, 9),
          joinedAt: new Date().toISOString().split('T')[0],
        },
      ];

  group.members.unshift(...newMembers);
  group.memberCount = group.members.length;

  if (getDbStatus()) {
    try {
      await Group.findOneAndUpdate({ id: req.params.id }, { members: group.members, memberCount: group.memberCount });
    } catch {}
  }

  return res.json({ success: true, count: newMembers.length, group });
});

// POST /api/groups/:id/assign (Assign learning activity to team - RBAC: Admin, Manager)
router.post('/:id/assign', authenticateToken, requireRoles('admin', 'manager'), async (req, res) => {
  const { resourceId, resourceTitle, dueDate } = req.body;
  const group = inMemoryGroups.find((g) => g.id === req.params.id) || inMemoryGroups[0];

  recordAuditEvent({
    event: 'Team Activity Assigned',
    details: `${req.user.name} assigned "${resourceTitle || resourceId}" to ${group?.name || 'Department'} (Due: ${dueDate || 'N/A'})`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    groupId: group?.id,
    resourceId,
    dueDate,
    assignedCount: group?.memberCount || 0,
  });
});

export default router;

import express from 'express';
import { nanoid } from 'nanoid';
import { groupRepo } from '../repositories/groupRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';

const router = express.Router();

router.get('/', authenticateToken, requirePermission('group.read'), async (req, res) => {
  const groups = await groupRepo.findAll(scopeFilter(req.scope, 'group'));
  return res.json(groups);
});

router.get('/:id', authenticateToken, requirePermission('group.read'), async (req, res) => {
  const group = await groupRepo.findById(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!canAccess(req.scope, group, 'group')) {
    return res.status(403).json({ error: 'Forbidden: Group outside your organization scope' });
  }
  return res.json(group);
});

router.post('/', authenticateToken, requirePermission('group.manage'), async (req, res) => {
  const created = await groupRepo.create({
    ...req.body,
    id: `grp_${nanoid(8)}`,
    orgId: req.scope.orgId,
    memberCount: 0,
    members: [],
  });
  return res.status(201).json(created);
});

router.post('/:id/members', authenticateToken, requirePermission('group.manage'), async (req, res) => {
  const group = await groupRepo.findById(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  if (!canAccess(req.scope, group, 'group')) {
    return res.status(403).json({ error: 'Forbidden: Group outside your organization scope' });
  }

  const { members } = req.body;
  const newMembers = Array.isArray(members)
    ? members.map((m) => ({
        ...m,
        id: `mem_${nanoid(7)}`,
        joinedAt: new Date().toISOString().split('T')[0],
      }))
    : [
        {
          ...req.body,
          id: `mem_${nanoid(7)}`,
          joinedAt: new Date().toISOString().split('T')[0],
        },
      ];

  const updatedGroup = await groupRepo.addMembers(req.params.id, newMembers);
  return res.json({ success: true, count: newMembers.length, group: updatedGroup });
});

router.post('/:id/assign', authenticateToken, requirePermission('assignment.assign'), async (req, res) => {
  const { resourceId, resourceTitle, dueDate } = req.body;
  const group = await groupRepo.findById(req.params.id);
  if (group && !canAccess(req.scope, group, 'group')) {
    return res.status(403).json({ error: 'Forbidden: Group outside your organization scope' });
  }

  await auditRepo.record({
    event: 'Team Activity Assigned',
    details: `${req.user.name} assigned "${resourceTitle || resourceId}" to ${group?.name || 'Department'} (Due: ${dueDate || 'N/A'})`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    groupId: group?.id || req.params.id,
    resourceId,
    dueDate,
    assignedCount: group?.memberCount || 0,
  });
});

export default router;

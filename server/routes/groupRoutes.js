import express from 'express';
import { Group } from '../models/Group.js';
import { SEED_GROUPS } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';

const router = express.Router();
let inMemoryGroups = [...SEED_GROUPS];

// GET /api/groups
router.get('/', async (req, res) => {
  if (getDbStatus()) {
    try {
      const dbGroups = await Group.find();
      if (dbGroups.length > 0) return res.json(dbGroups);
    } catch {}
  }
  return res.json(inMemoryGroups);
});

// GET /api/groups/:id
router.get('/:id', async (req, res) => {
  const group = inMemoryGroups.find((g) => g.id === req.params.id);
  if (!group) return res.status(404).json({ error: 'Group not found' });
  return res.json(group);
});

// POST /api/groups
router.post('/', async (req, res) => {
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

// POST /api/groups/:id/members (Single or bulk import)
router.post('/:id/members', async (req, res) => {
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

export default router;


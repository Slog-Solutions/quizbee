import express from 'express';
import { Resource } from '../models/Resource.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { registerResourceInStore } from '../utils/sessionStore.js';
import { store } from '../services/dataStore.js';

const router = express.Router();

// GET /api/resources (Row-level RBAC: Learners only see published resources)
router.get('/', authenticateToken, async (req, res) => {
  let list = store.resources;
  if (getDbStatus()) {
    try {
      const dbResources = await Resource.find();
      if (dbResources.length > 0) list = dbResources;
    } catch {}
  }

  if (req.user.role === 'learner') {
    return res.json(list.filter((r) => r.status === 'published'));
  }
  return res.json(list);
});

// GET /api/resources/:id
router.get('/:id', authenticateToken, async (req, res) => {
  const item = store.resources.find((r) => r.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Resource not found' });
  if (req.user.role === 'learner' && item.status !== 'published') {
    return res.status(403).json({ error: 'Forbidden: Draft resources are not accessible to learners' });
  }
  return res.json(item);
});

// POST /api/resources (RBAC: Admin & Trainer only)
router.post('/', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const newResource = {
    ...req.body,
    id: 'res_' + Math.random().toString(36).substring(2, 9),
    ownerId: req.user.id,
    ownerName: req.user.name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  store.resources.unshift(newResource);
  registerResourceInStore(newResource);

  if (getDbStatus()) {
    try {
      await Resource.create(newResource);
    } catch {}
  }

  return res.status(201).json(newResource);
});

// PUT /api/resources/:id (RBAC: Admin & Trainer only)
router.put('/:id', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const idx = store.resources.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Resource not found' });

  store.resources[idx] = {
    ...store.resources[idx],
    ...req.body,
    updatedAt: new Date().toISOString(),
  };
  registerResourceInStore(store.resources[idx]);

  if (getDbStatus()) {
    try {
      await Resource.findOneAndUpdate({ id: req.params.id }, store.resources[idx]);
    } catch {}
  }

  return res.json(store.resources[idx]);
});

// DELETE /api/resources/:id (RBAC: Admin & Trainer only)
router.delete('/:id', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  store.resources = store.resources.filter((r) => r.id !== req.params.id);

  if (getDbStatus()) {
    try {
      await Resource.findOneAndDelete({ id: req.params.id });
    } catch {}
  }

  return res.json({ success: true, message: 'Resource deleted' });
});

export default router;

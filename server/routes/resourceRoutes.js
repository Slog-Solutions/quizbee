import express from 'express';
import { Resource } from '../models/Resource.js';
import { SEED_RESOURCES } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';

const router = express.Router();
let inMemoryResources = [...SEED_RESOURCES];

// GET /api/resources
router.get('/', async (req, res) => {
  if (getDbStatus()) {
    try {
      const dbResources = await Resource.find();
      if (dbResources.length > 0) return res.json(dbResources);
    } catch {}
  }
  return res.json(inMemoryResources);
});

// GET /api/resources/:id
router.get('/:id', async (req, res) => {
  const item = inMemoryResources.find((r) => r.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Resource not found' });
  return res.json(item);
});

// POST /api/resources
router.post('/', async (req, res) => {
  const newResource = {
    ...req.body,
    id: 'res_' + Math.random().toString(36).substring(2, 9),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  inMemoryResources.unshift(newResource);

  if (getDbStatus()) {
    try {
      await Resource.create(newResource);
    } catch {}
  }

  return res.status(201).json(newResource);
});

// PUT /api/resources/:id
router.put('/:id', async (req, res) => {
  const idx = inMemoryResources.findIndex((r) => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Resource not found' });

  inMemoryResources[idx] = {
    ...inMemoryResources[idx],
    ...req.body,
    updatedAt: new Date().toISOString(),
  };

  if (getDbStatus()) {
    try {
      await Resource.findOneAndUpdate({ id: req.params.id }, req.body);
    } catch {}
  }

  return res.json(inMemoryResources[idx]);
});

// DELETE /api/resources/:id
router.delete('/:id', async (req, res) => {
  inMemoryResources = inMemoryResources.filter((r) => r.id !== req.params.id);

  if (getDbStatus()) {
    try {
      await Resource.deleteOne({ id: req.params.id });
    } catch {}
  }

  return res.json({ success: true });
});

export default router;

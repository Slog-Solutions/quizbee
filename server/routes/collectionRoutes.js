import express from 'express';
import { nanoid } from 'nanoid';
import { collectionRepo } from '../repositories/collectionRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  requirePermission,
  scopeFilter,
  canAccess,
  resolveTenantPlacement,
  stripProtectedTenantFields,
} from '../auth/rbac.js';

const router = express.Router();

// GET /api/collections (Scoped list)
router.get('/', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'collection');
  const list = await collectionRepo.findAll(filter);
  return res.json(list);
});

// GET /api/collections/:id
router.get('/:id', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const col = await collectionRepo.findById(req.params.id);
  if (!col) return res.status(404).json({ error: 'Collection not found' });
  if (!canAccess(req.scope, col, 'collection')) {
    return res.status(403).json({ error: 'Forbidden: Collection outside your scope' });
  }
  return res.json(col);
});

// POST /api/collections
router.post('/', authenticateToken, requirePermission('content.create'), async (req, res) => {
  const { title } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: 'Collection title is required' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: true,
    defaultVisibility: req.scope.track === 'education' ? 'private' : 'org',
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeBody = stripProtectedTenantFields(req.body);
  const created = await collectionRepo.create({
    ...safeBody,
    id: `col_${nanoid(8)}`,
    title: String(title).trim().slice(0, 120),
    ownerId: req.user.id,
    ownerName: req.user.name,
    orgId: placement.orgId,
    organizationId: placement.organizationId,
    schoolId: placement.schoolId,
    districtId: placement.districtId,
    visibility: placement.visibility,
    resourceIds: Array.isArray(req.body.resourceIds) ? req.body.resourceIds.map(String) : [],
  });
  return res.status(201).json(created);
});

// PUT /api/collections/:id
router.put('/:id', authenticateToken, requirePermission('content.edit'), async (req, res) => {
  const existing = await collectionRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Collection not found' });
  if (!canAccess(req.scope, existing, 'collection')) {
    return res.status(403).json({ error: 'Forbidden: Collection outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the collection owner can edit' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: req.body?.visibility !== undefined,
    defaultVisibility: existing.visibility,
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeUpdates = stripProtectedTenantFields(req.body);
  if (req.body?.visibility !== undefined) safeUpdates.visibility = placement.visibility;

  const updated = await collectionRepo.updateById(req.params.id, safeUpdates);
  return res.json(updated);
});

// DELETE /api/collections/:id
router.delete('/:id', authenticateToken, requirePermission('content.delete'), async (req, res) => {
  const existing = await collectionRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Collection not found' });
  if (!canAccess(req.scope, existing, 'collection')) {
    return res.status(403).json({ error: 'Forbidden: Collection outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the collection owner can delete' });
  }
  await collectionRepo.deleteById(req.params.id);
  return res.json({ success: true });
});

export default router;

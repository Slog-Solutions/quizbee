import express from 'express';
import { nanoid } from 'nanoid';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  requirePermission,
  scopeFilter,
  canAccess,
  resolveTenantPlacement,
  stripProtectedTenantFields,
} from '../auth/rbac.js';
import { toPublicResource } from '../serializers/resource.js';
import { normalizeResourceQuestions, validateQuestion } from '../questionTypes/index.js';
import { hasPermission } from '../../shared/permissions.ts';

const router = express.Router();

// GET /api/resources (Permission: content.read + tenant/row-level scoping + answer key stripping)
router.get('/', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const includeAnswerKey = hasPermission(req.user.role, 'content.create');
  const filter = scopeFilter(req.scope, 'resource');
  const [list, accommodations] = await Promise.all([
    resourceRepo.findAll(filter),
    !includeAnswerKey ? accommodationRepo.findByUserId(req.user.id) : Promise.resolve(null),
  ]);
  return res.json(list.map((r) => toPublicResource(r, { includeAnswerKey, accommodations })));
});

// GET /api/resources/:id
router.get('/:id', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const item = await resourceRepo.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Resource not found' });

  if (!canAccess(req.scope, item, 'resource')) {
    return res.status(403).json({
      error: 'Forbidden: Resource is draft or outside your organization/school scope',
    });
  }

  const includeAnswerKey = hasPermission(req.user.role, 'content.create');
  const accommodations = !includeAnswerKey ? await accommodationRepo.findByUserId(req.user.id) : null;
  return res.json(toPublicResource(item, { includeAnswerKey, accommodations }));
});

// POST /api/resources (Permission: content.create)
router.post('/', authenticateToken, requirePermission('content.create'), async (req, res) => {
  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: true,
    defaultVisibility: req.scope.track === 'education' ? 'private' : 'org',
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeBody = stripProtectedTenantFields(req.body);
  if (Array.isArray(safeBody.questions)) {
    for (const q of safeBody.questions) {
      const check = validateQuestion(q);
      if (!check.valid) {
        return res.status(400).json({ error: `Invalid question (${q?.type || 'unknown'}): ${check.errors.join('; ')}` });
      }
    }
    safeBody.questions = normalizeResourceQuestions(safeBody.questions);
  }

  const created = await resourceRepo.create({
    ...safeBody,
    id: `res_${nanoid(8)}`,
    ownerId: req.user.id,
    ownerName: req.user.name,
    orgId: placement.orgId,
    organizationId: placement.organizationId,
    schoolId: placement.schoolId,
    districtId: placement.districtId,
    visibility: placement.visibility,
  });
  return res.status(201).json(toPublicResource(created, { includeAnswerKey: true }));
});

// PUT /api/resources/:id (Permission: content.edit + ownership/tenant scope)
router.put('/:id', authenticateToken, requirePermission('content.edit'), async (req, res) => {
  const existing = await resourceRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Resource not found' });
  if (!canAccess(req.scope, existing, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Cannot edit resource outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the resource creator can edit this resource' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: req.body?.visibility !== undefined,
    defaultVisibility: existing.visibility,
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeUpdates = stripProtectedTenantFields(req.body);
  if (req.body?.visibility !== undefined) {
    safeUpdates.visibility = placement.visibility;
  }
  if (Array.isArray(safeUpdates.questions)) {
    for (const q of safeUpdates.questions) {
      const check = validateQuestion(q);
      if (!check.valid) {
        return res.status(400).json({ error: `Invalid question (${q?.type || 'unknown'}): ${check.errors.join('; ')}` });
      }
    }
    safeUpdates.questions = normalizeResourceQuestions(safeUpdates.questions);
  }

  const updated = await resourceRepo.updateById(req.params.id, safeUpdates);
  return res.json(toPublicResource(updated, { includeAnswerKey: true }));
});

// DELETE /api/resources/:id (Permission: content.delete + ownership/tenant scope)
router.delete('/:id', authenticateToken, requirePermission('content.delete'), async (req, res) => {
  const existing = await resourceRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Resource not found' });
  if (!canAccess(req.scope, existing, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Cannot delete resource outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the resource creator can delete this resource' });
  }
  await resourceRepo.deleteById(req.params.id);
  return res.json({ success: true, message: 'Resource deleted' });
});

export default router;

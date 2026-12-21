import express from 'express';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { scopeFilter, canAccess } from '../auth/rbac.js';

const router = express.Router();

// GET /api/orgs (Scoped to institution)
router.get('/', authenticateToken, async (req, res) => {
  const filter = scopeFilter(req.scope, 'organization');
  const orgs = await organizationRepo.findAll(filter);
  return res.json(orgs);
});

// GET /api/orgs/:id
router.get('/:id', authenticateToken, async (req, res) => {
  const org = await organizationRepo.findById(req.params.id);
  if (!org) return res.status(404).json({ error: 'Institution not found' });
  if (!canAccess(req.scope, org, 'organization')) {
    return res.status(403).json({ error: 'Forbidden: Institution outside your scope' });
  }
  return res.json(org);
});

export default router;

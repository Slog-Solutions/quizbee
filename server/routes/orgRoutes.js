import express from 'express';
import { nanoid } from 'nanoid';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';

const router = express.Router();

// Public school search for teacher signup ("Find your school" / "My school isn't listed")
router.get('/schools', async (req, res) => {
  const schools = await organizationRepo.searchSchools(req.query.q);
  return res.json(
    schools.map((s) => ({
      id: s.id,
      name: s.name,
      parentOrgId: s.parentOrgId || null,
      city: s.city || '',
      state: s.state || '',
    }))
  );
});

// GET /api/orgs (Scoped to user's organization / school / district hierarchy)
router.get('/', authenticateToken, async (req, res) => {
  const filter = scopeFilter(req.scope, 'organization');
  const orgs = await organizationRepo.findAll(filter);
  return res.json(orgs);
});

// GET /api/orgs/:id (Single org scope check)
router.get('/:id', authenticateToken, async (req, res) => {
  const org = await organizationRepo.findById(req.params.id);
  if (!org) return res.status(404).json({ error: 'Organization not found' });
  if (!canAccess(req.scope, org, 'organization')) {
    return res.status(403).json({ error: 'Forbidden: Organization outside your tenant scope' });
  }
  return res.json(org);
});

// POST /api/orgs (District admins can register child schools; org admins create sub-orgs)
router.post('/', authenticateToken, requirePermission('district.admin'), async (req, res) => {
  const { name, city = '', state = '', domain = '' } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'School name is required' });
  }

  const created = await organizationRepo.create({
    id: `org_sch_${nanoid(8)}`,
    name: String(name).trim(),
    type: 'school',
    parentOrgId: req.scope.districtId || req.scope.orgId,
    plan: 'district',
    city,
    state,
    domain,
  });

  return res.status(201).json(created);
});

export default router;

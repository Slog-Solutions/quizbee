import express from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { auditRepo } from '../repositories/auditRepo.js';

const router = express.Router();

// GET /api/audit (RBAC: Admin ONLY)
router.get('/', authenticateToken, requireRoles('admin', 'district_admin'), async (req, res) => {
  const events = await auditRepo.findRecent(100);
  return res.json(events);
});

export default router;

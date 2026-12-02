import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission } from '../auth/rbac.js';
import { auditRepo } from '../repositories/auditRepo.js';

const router = express.Router();

// GET /api/audit (Permission: org.audit.read)
router.get('/', authenticateToken, requirePermission('org.audit.read'), async (req, res) => {
  const events = await auditRepo.findRecent(100);
  return res.json(events);
});

export default router;

import express from 'express';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { getAuditEvents } from '../utils/auditStore.js';

const router = express.Router();

// GET /api/audit (RBAC: Admin ONLY)
router.get('/', authenticateToken, requireRoles('admin'), (req, res) => {
  return res.json(getAuditEvents());
});

export default router;

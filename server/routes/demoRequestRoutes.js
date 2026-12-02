import express from 'express';
import { nanoid } from 'nanoid';
import { demoRequestRepo } from '../repositories/demoRequestRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission } from '../auth/rbac.js';

const router = express.Router();

// Public submission for School Admin, District Admin, and Enterprise quote requests
router.post('/', async (req, res) => {
  const {
    name,
    email,
    roleTitle = 'School / District Administrator',
    organizationName,
    organizationType = 'school',
    schoolCount = 1,
    studentCount = 500,
    phone = '',
    notes = '',
  } = req.body;

  if (!name || !email || !organizationName) {
    return res.status(400).json({
      error: 'Name, institutional email, and school/district name are required',
    });
  }

  const created = await demoRequestRepo.create({
    id: `demo_${nanoid(8)}`,
    name: String(name).trim().slice(0, 100),
    email: String(email).trim().toLowerCase(),
    roleTitle: String(roleTitle).trim(),
    organizationName: String(organizationName).trim(),
    organizationType: ['school', 'district', 'business'].includes(organizationType)
      ? organizationType
      : 'school',
    schoolCount: Number(schoolCount) || 1,
    studentCount: Number(studentCount) || 500,
    phone,
    notes,
  });

  await auditRepo.record({
    event: 'Institutional Demo Requested',
    details: `${created.organizationName} (${created.organizationType}) requested admin demo via ${created.email}`,
    actor: created.email,
    actorRole: 'prospect',
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.status(201).json({
    success: true,
    request: created,
    message: 'Demo request received. Our school onboarding specialist will reach out with an admin invite link.',
  });
});

router.get('/', authenticateToken, requirePermission('org.admin'), async (req, res) => {
  const requests = await demoRequestRepo.findAll();
  return res.json(requests);
});

export default router;

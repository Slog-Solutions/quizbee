import express from 'express';
import { nanoid } from 'nanoid';
import crypto from 'crypto';
import { classRepo } from '../repositories/classRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { studentProfileRepo } from '../repositories/studentProfileRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken, generateToken, verifyTokenValue } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess, resolveTenantPlacement, DEFAULT_ORG_ID } from '../auth/rbac.js';
import { checkAndConsumeQuota, checkSubscriptionActive } from '../services/planService.js';
import { sanitizeUser } from './authRoutes.js';
import { ROLE_PORTAL } from '../../shared/roles.ts';
import { ROLE_PERMISSIONS } from '../../shared/permissions.ts';

const router = express.Router();

const REFRESH_COOKIE_NAME = 'qb_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const generateClassJoinCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
};

// Public minimal class preview for /join/class/:classCode (NO student roster PII)
router.get('/code/:joinCode', async (req, res) => {
  const cls = await classRepo.findByJoinCode(req.params.joinCode);
  if (!cls) return res.status(404).json({ error: 'Class not found for this join code' });
  const org = cls.orgId ? await organizationRepo.findById(cls.orgId) : null;
  return res.json({
    id: cls.id,
    name: cls.name,
    subject: cls.subject,
    gradeLevel: cls.gradeLevel,
    ownerName: cls.ownerName,
    joinCode: cls.joinCode,
    schoolName: org?.name || 'Oakridge College & High School',
  });
});

// POST /api/classes/join-by-code (Learner class enrollment or minor-friendly username signup)
router.post('/join-by-code', async (req, res) => {
  const { joinCode, username, name, password, email, gradeLevel, isMinor = false } = req.body;
  const cls = await classRepo.findByJoinCode(joinCode);
  if (!cls) return res.status(404).json({ error: 'Invalid class join code' });

  let userDoc = null;
  const authHeader = req.headers['authorization'];
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = verifyTokenValue(authHeader.split(' ')[1]);
      userDoc = await userRepo.findByIdSafe(decoded.id);
    } catch {}
  }

  if (userDoc) {
    if (userDoc.status === 'Suspended' || userDoc.approvalStatus === 'suspended') {
      return res.status(403).json({ error: 'Forbidden: Account is suspended' });
    }
    if (userDoc.role !== 'learner') {
      return res.status(403).json({
        error: 'Forbidden: Only learner accounts can enroll in a class via class code',
      });
    }
  }

  const resolvedClassOrgId = cls.orgId || DEFAULT_ORG_ID;

  if (!userDoc) {
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : undefined;
    if ((!cleanUsername && !cleanEmail) || !password || String(password).length < 6) {
      return res.status(400).json({
        error: 'Username (or email) and password (min 6 chars) are required to join this class',
      });
    }

    if (cleanUsername) {
      const existingByUsername = await userRepo.findByUsername(cleanUsername);
      if (existingByUsername) {
        return res.status(409).json({ error: 'That username is already taken. Sign in or pick another.' });
      }
    }
    if (cleanEmail) {
      const existingByEmail = await userRepo.findByIdentifier(cleanEmail);
      if (existingByEmail) {
        return res.status(409).json({ error: 'That email already has an account. Please sign in.' });
      }
    }

    const org = await organizationRepo.findById(resolvedClassOrgId);
    userDoc = await userRepo.create({
      id: `usr_lrn_${nanoid(8)}`,
      username: cleanUsername || undefined,
      email: cleanEmail,
      name: String(name || cleanUsername || 'Student').slice(0, 80),
      password: String(password),
      role: 'learner',
      approvalStatus: 'active',
      orgId: resolvedClassOrgId,
      organizationId: resolvedClassOrgId,
      organizationName: org?.name || 'Oakridge College & High School',
      gradeLevel: gradeLevel || cls.gradeLevel || '10',
      isMinor: Boolean(isMinor),
      authProvider: 'local',
      department: 'Student',
      jobTitle: 'Student',
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    });

    await studentProfileRepo.upsertForUser(userDoc.id, { avatar: '🐝', coins: 100, xp: 0 });
    await accommodationRepo.upsertForUser(userDoc.id, {});
  }

  const updatedClass = await classRepo.addStudentToRoster(cls.id, {
    userId: userDoc.id,
    name: userDoc.name,
    username: userDoc.username || undefined,
    email: userDoc.email || undefined,
    joinedAt: new Date().toISOString(),
  });

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');
  await refreshTokenRepo.create({
    tokenHash,
    userId: userDoc.id,
    familyId: `fam_${crypto.randomBytes(8).toString('hex')}`,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  res.cookie(REFRESH_COOKIE_NAME, rawRefresh, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS,
  });

  await auditRepo.record({
    event: 'Learner Joined Class',
    details: `${userDoc.name} joined class ${cls.name} (${cls.joinCode})`,
    actor: userDoc.email || userDoc.username || userDoc.id,
    actorRole: userDoc.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const token = generateToken(userDoc);
  return res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(userDoc),
    permissions: ROLE_PERMISSIONS[userDoc.role] || [],
    rolePortal: ROLE_PORTAL[userDoc.role] || '/learn',
    class: updatedClass,
  });
});

// GET /api/classes (RBAC: class.read + scoping)
router.get('/', authenticateToken, requirePermission('class.read'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'class');
  const classes = await classRepo.findAll(filter);
  return res.json(classes);
});

// GET /api/classes/:id
router.get('/:id', authenticateToken, requirePermission('class.read'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: Class belongs to another teacher or institution' });
  }
  return res.json(cls);
});

// POST /api/classes (RBAC: class.manage)
router.post('/', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const { name, subject = 'General', gradeLevel = 'Undergraduate', color = '#FF319F' } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Class name is required' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body);
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const quota = await checkAndConsumeQuota(placement.orgId, 'classes', 1);
  if (!quota.ok) {
    return res.status(quota.status).json({ error: quota.error, code: quota.code, subscription: quota.subscription });
  }

  const created = await classRepo.create({
    id: `cls_${nanoid(8)}`,
    name: String(name).trim(),
    subject,
    gradeLevel,
    color,
    ownerId: req.user.id,
    ownerName: req.user.name,
    coTeacherIds: [],
    orgId: placement.orgId,
    joinCode: generateClassJoinCode(),
    roster: [],
    source: 'manual',
    archived: false,
  });

  return res.status(201).json(created);
});

// PATCH /api/classes/:id (RBAC: class.manage + ownership/admin check)
router.patch('/:id', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this class' });
  }
  const activeSub = await checkSubscriptionActive(req.scope.orgId);
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code, subscription: activeSub.subscription });
  }

  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = String(req.body.name).trim();
  if (req.body.subject !== undefined) allowedUpdates.subject = req.body.subject;
  if (req.body.gradeLevel !== undefined) allowedUpdates.gradeLevel = req.body.gradeLevel;
  if (req.body.color !== undefined) allowedUpdates.color = req.body.color;
  if (req.body.archived !== undefined) allowedUpdates.archived = Boolean(req.body.archived);
  if (Array.isArray(req.body.coTeacherIds)) allowedUpdates.coTeacherIds = req.body.coTeacherIds;
  if (req.body.regenerateJoinCode) allowedUpdates.joinCode = generateClassJoinCode();

  const updated = await classRepo.updateById(cls.id, allowedUpdates);
  return res.json(updated);
});

// POST /api/classes/:id/roster (Teacher/Admin adds learner to class roster directly)
router.post('/:id/roster', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this class roster' });
  }

  const { userId, identifier } = req.body || {};
  const targetUser = userId
    ? await userRepo.findByIdSafe(userId)
    : identifier
    ? await userRepo.findByIdentifier(identifier)
    : null;

  if (!targetUser || targetUser.role !== 'learner') {
    return res.status(404).json({ error: 'Learner account not found' });
  }

  const updated = await classRepo.addStudentToRoster(cls.id, {
    userId: targetUser.id,
    name: targetUser.name,
    username: targetUser.username || undefined,
    email: targetUser.email || undefined,
    joinedAt: new Date().toISOString(),
  });
  return res.json(updated);
});

// DELETE /api/classes/:id/roster/:userId (Teacher/Admin removes learner from roster)
router.delete('/:id/roster/:userId', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this class roster' });
  }
  const updated = await classRepo.removeStudentFromRoster(cls.id, req.params.userId);
  return res.json(updated);
});

export default router;

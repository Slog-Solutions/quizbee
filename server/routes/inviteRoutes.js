import express from 'express';
import crypto from 'crypto';
import { nanoid } from 'nanoid';
import { inviteRepo } from '../repositories/inviteRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess, getUserPermissions, DEFAULT_ORG_ID } from '../auth/rbac.js';
import { createScopedInvite, hashInviteToken } from '../services/inviteService.js';
import { sanitizeUser } from './authRoutes.js';
import { ROLE_PORTAL } from '../../shared/roles.ts';
import { DEFAULT_ACTIVE_TEACHER_RIGHTS } from '../../shared/permissions.ts';

const router = express.Router();

const REFRESH_COOKIE_NAME = 'qb_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// GET /api/invites
router.get('/', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'invite');
  const invites = await inviteRepo.findAll(filter);
  return res.json(invites);
});

// POST /api/invites
router.post('/', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  try {
    const result = await createScopedInvite({
      inviter: req.user,
      scope: req.scope,
      body: req.body,
      ip: req.ip || 'unknown',
    });
    return res.status(201).json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

// GET /api/invites/:token
router.get('/:token', async (req, res) => {
  const invite = await inviteRepo.findByTokenHash(hashInviteToken(req.params.token));
  if (!invite) {
    return res.status(404).json({ valid: false, error: 'Invitation token not found or invalid' });
  }
  if (invite.status !== 'pending') {
    return res.status(410).json({ valid: false, error: `Invitation has already been ${invite.status}` });
  }
  if (new Date(invite.expiresAt) < new Date()) {
    return res.status(410).json({ valid: false, error: 'Invitation token has expired' });
  }

  return res.json({
    valid: true,
    email: invite.email,
    name: invite.name,
    role: invite.role,
    organizationName: invite.organizationName,
    orgId: invite.orgId,
    department: invite.department,
  });
});

// POST /api/invites/:token/accept
router.post('/:token/accept', async (req, res) => {
  const { name, password } = req.body;
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Please choose a password of at least 8 characters' });
  }

  const tokenHash = hashInviteToken(req.params.token);
  const invite = await inviteRepo.claimPendingByTokenHash(tokenHash);
  if (!invite) {
    const existingInvite = await inviteRepo.findByTokenHash(tokenHash);
    if (!existingInvite) {
      return res.status(404).json({ error: 'Invitation token not found' });
    }
    return res.status(410).json({ error: 'Invitation token is no longer active' });
  }

  const existing = await userRepo.findByIdentifier(invite.email);
  if (existing) {
    await inviteRepo.restorePendingById(invite.id);
    return res.status(409).json({ error: 'Account already exists for this email. Please sign in.' });
  }

  let createdUser;
  try {
    createdUser = await userRepo.create({
      id: `usr_${nanoid(8)}`,
      name: String(name || invite.name || invite.email.split('@')[0]).slice(0, 80),
      email: invite.email,
      password: String(password),
      role: invite.role,
      approvalStatus: 'active',
      teacherRights:
        invite.role === 'teacher'
          ? { ...DEFAULT_ACTIVE_TEACHER_RIGHTS, ...(invite.teacherRights || {}) }
          : undefined,
      orgId: invite.orgId || DEFAULT_ORG_ID,
      organizationId: invite.orgId || DEFAULT_ORG_ID,
      organizationName: invite.organizationName || 'Oakridge College & High School',
      department: invite.department || 'General Studies',
      jobTitle: invite.jobTitle || (invite.role === 'teacher' ? 'Faculty' : 'Student'),
      status: 'Active',
    });
  } catch (err) {
    await inviteRepo.restorePendingById(invite.id);
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Account already exists for this email. Please sign in.' });
    }
    throw err;
  }

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  await refreshTokenRepo.create({
    tokenHash: hashInviteToken(rawRefresh),
    userId: createdUser.id,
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
    event: 'Invitation Accepted',
    details: `${createdUser.email} accepted invite as [${createdUser.role}]`,
    actor: createdUser.email,
    actorRole: createdUser.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const token = generateToken(createdUser);
  return res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(createdUser),
    permissions: getUserPermissions(createdUser),
    rolePortal: ROLE_PORTAL[createdUser.role] || '/learn',
  });
});

// DELETE /api/invites/:id
router.delete('/:id', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  const list = await inviteRepo.findAll(scopeFilter(req.scope, 'invite'));
  const target = list.find((i) => i.id === req.params.id);
  if (!target || !canAccess(req.scope, target, 'invite')) {
    return res.status(404).json({ error: 'Invite not found in your scope' });
  }
  await inviteRepo.revokeById(target.id);
  return res.json({ success: true });
});

export default router;

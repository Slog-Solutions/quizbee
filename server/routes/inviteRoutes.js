import express from 'express';
import crypto from 'crypto';
import { nanoid } from 'nanoid';
import { inviteRepo } from '../repositories/inviteRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';
import { ALL_ROLES, ROLE_PORTAL } from '../../shared/roles.ts';
import { ROLE_PERMISSIONS } from '../../shared/permissions.ts';

const router = express.Router();

const REFRESH_COOKIE_NAME = 'qb_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const hashToken = (raw) => crypto.createHash('sha256').update(String(raw || '')).digest('hex');

// GET /api/invites (Admin / School Admin / District Admin scoped list)
router.get('/', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'invite');
  const invites = await inviteRepo.findAll(filter);
  return res.json(invites);
});

// POST /api/invites (Create cryptographically signed invite token — never creates Welcome@123 passwords)
router.post('/', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  const { name = '', email, role = 'learner', department = 'General', jobTitle = 'Team Member', schoolId } = req.body;
  if (!email || !String(email).includes('@')) {
    return res.status(400).json({ error: 'A valid work or school email is required' });
  }
  if (!ALL_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }

  // Prevent school_admin from minting platform admin or district_admin invites
  if (req.user.role === 'school_admin' && ['admin', 'district_admin'].includes(role)) {
    return res.status(403).json({ error: 'Forbidden: School admins cannot invite district or platform admins' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'A user with this email already exists' });
  }

  const rawToken = `inv_${crypto.randomBytes(24).toString('hex')}`;
  const targetSchoolId = schoolId || req.scope.schoolIds?.[0] || null;
  const targetOrgId = targetSchoolId || req.scope.orgId || 'org_acme';

  const invite = await inviteRepo.create({
    id: `inv_${nanoid(8)}`,
    tokenHash: hashToken(rawToken),
    email: normalizedEmail,
    name: String(name || normalizedEmail.split('@')[0]).slice(0, 80),
    role,
    orgId: targetOrgId,
    organizationName: req.user.organizationName || 'Quizbee Workspace',
    schoolId: targetSchoolId,
    districtId: req.scope.districtId || null,
    department,
    jobTitle,
    invitedById: req.user.id,
    status: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await auditRepo.record({
    event: 'Invitation Issued',
    details: `${req.user.email} issued [${role}] invite for ${normalizedEmail}`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const { tokenHash: _omit, ...safeInvite } = invite;
  return res.status(201).json({
    success: true,
    invite: safeInvite,
    rawToken,
    inviteUrl: `/invite/${rawToken}`,
  });
});

// GET /api/invites/:token (Public validation on InviteAcceptPage — returns safe metadata)
router.get('/:token', async (req, res) => {
  const invite = await inviteRepo.findByTokenHash(hashToken(req.params.token));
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

// POST /api/invites/:token/accept (Validates token, lets user set personal password, honors invite role/org)
router.post('/:token/accept', async (req, res) => {
  const { name, password } = req.body;
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'Please choose a password of at least 8 characters' });
  }

  const invite = await inviteRepo.findByTokenHash(hashToken(req.params.token));
  if (!invite) {
    return res.status(404).json({ error: 'Invitation token not found' });
  }
  if (invite.status !== 'pending' || new Date(invite.expiresAt) < new Date()) {
    return res.status(410).json({ error: 'Invitation token is no longer active' });
  }

  const existing = await userRepo.findByIdentifier(invite.email);
  if (existing) {
    return res.status(409).json({ error: 'Account already exists for this email. Please sign in.' });
  }

  const createdUser = await userRepo.create({
    id: `usr_${nanoid(8)}`,
    name: String(name || invite.name || invite.email.split('@')[0]).slice(0, 80),
    email: invite.email,
    password: String(password),
    role: invite.role,
    orgId: invite.orgId,
    organizationId: invite.orgId,
    organizationName: invite.organizationName,
    schoolIds: invite.schoolId ? [invite.schoolId] : [],
    districtId: invite.districtId || undefined,
    department: invite.department || 'General',
    jobTitle: invite.jobTitle || 'Member',
    status: 'Active',
  });

  await inviteRepo.markAccepted(invite.id);

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  await refreshTokenRepo.create({
    tokenHash: hashToken(rawRefresh),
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
    user: createdUser,
    permissions: ROLE_PERMISSIONS[createdUser.role] || [],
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

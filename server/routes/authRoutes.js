import express from 'express';
import crypto from 'crypto';
import { userRepo } from '../repositories/userRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { createScopedInvite } from '../services/inviteService.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess, getUserPermissions, DEFAULT_ORG_ID } from '../auth/rbac.js';
import { ensureOrgSubscription } from '../services/planService.js';
import { ROLE_PORTAL, ALL_ROLES } from '../../shared/roles.ts';
import { createInitialSubscription } from '../../shared/plans.ts';
import {
  DEFAULT_ACTIVE_TEACHER_RIGHTS,
  DEFAULT_PENDING_TEACHER_RIGHTS,
} from '../../shared/permissions.ts';

const router = express.Router();

const REFRESH_COOKIE_NAME = 'qb_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

const setRefreshCookie = (res, rawToken) => {
  res.cookie(REFRESH_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS,
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
  });
};

const issueRefreshSession = async (res, userId, familyId = null) => {
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = hashToken(rawToken);
  const newFamilyId = familyId || `fam_${crypto.randomBytes(8).toString('hex')}`;
  await refreshTokenRepo.create({
    tokenHash,
    userId,
    familyId: newFamilyId,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  setRefreshCookie(res, rawToken);
  return { rawToken, tokenHash, familyId: newFamilyId };
};

export const sanitizeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  username: u.username,
  role: u.role,
  approvalStatus: u.approvalStatus || 'active',
  teacherRights:
    u.role === 'teacher'
      ? {
          ...(u.approvalStatus === 'pending'
            ? DEFAULT_PENDING_TEACHER_RIGHTS
            : DEFAULT_ACTIVE_TEACHER_RIGHTS),
          ...(u.teacherRights?.toObject ? u.teacherRights.toObject() : u.teacherRights || {}),
        }
      : undefined,
  avatar: u.avatar,
  orgId: u.orgId || u.organizationId || DEFAULT_ORG_ID,
  organizationId: u.organizationId || u.orgId || DEFAULT_ORG_ID,
  organizationName: u.organizationName || 'Oakridge College & High School',
  gradeLevel: u.gradeLevel,
  isMinor: Boolean(u.isMinor),
  hasUsedFreePlan: Boolean(u.hasUsedFreePlan),
  authProvider: u.authProvider || 'local',
  department: u.department,
  jobTitle: u.jobTitle,
  status: u.status || 'Active',
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  const { loginId, email, password } = req.body;
  const identifier = String(email || loginId || '').trim().toLowerCase();
  const providedPassword = String(password || '').trim();

  if (!identifier || !providedPassword) {
    return res.status(400).json({
      error: 'Missing Credentials',
      message: 'Both Login ID/Email and Password are required.',
    });
  }

  const user = await userRepo.findByIdentifier(identifier);
  if (!user) {
    return res.status(401).json({
      error: 'Invalid Credentials',
      message: 'No account found with the provided Login ID/Email.',
    });
  }

  if (user.status === 'Suspended' || user.approvalStatus === 'suspended') {
    return res.status(403).json({
      error: 'Account Suspended',
      message: 'Your campus account has been suspended. Contact your administrator.',
    });
  }

  const isPasswordValid = await user.comparePassword(providedPassword);
  if (!isPasswordValid) {
    await auditRepo.record({
      event: 'Failed Auth Attempt',
      details: `Invalid password attempt for ${identifier}`,
      actor: identifier,
      actorRole: user.role,
      status: 'warning',
      ip: req.ip || 'unknown',
    });
    return res.status(401).json({
      error: 'Invalid Credentials',
      message: 'The password you entered is incorrect. Please check your credentials.',
    });
  }

  const token = generateToken(user);
  await issueRefreshSession(res, user.id);

  const safeUser = sanitizeUser(user);
  const subscription = await ensureOrgSubscription(safeUser.orgId);
  const permissions = getUserPermissions(user, subscription);
  await auditRepo.record({
    event: 'User Sign-In',
    details: `${safeUser.name} (${safeUser.email || safeUser.username}) authenticated as [${safeUser.role}]`,
    actor: safeUser.email || safeUser.username || safeUser.id,
    actorRole: safeUser.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    token,
    user: safeUser,
    permissions,
    subscription,
    rolePortal: ROLE_PORTAL[safeUser.role] || '/learn',
  });
});

/**
 * POST /api/auth/refresh
 */
router.post('/refresh', async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) {
    return res.status(401).json({ error: 'No refresh token cookie provided' });
  }

  const tokenHash = hashToken(rawToken);
  const stored = await refreshTokenRepo.findByTokenHash(tokenHash);

  if (!stored) {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'Invalid refresh token' });
  }

  if (stored.revokedAt) {
    await refreshTokenRepo.revokeFamily(stored.familyId);
    await auditRepo.record({
      event: 'Refresh Token Reuse Detected',
      details: `Revoked token family ${stored.familyId} for user ${stored.userId}`,
      actor: stored.userId,
      actorRole: 'unknown',
      status: 'error',
      ip: req.ip || 'unknown',
    });
    clearRefreshCookie(res);
    return res.status(401).json({
      error: 'Refresh Token Reused',
      message: 'Security alert: refresh token reuse detected. Entire session family revoked.',
    });
  }

  if (new Date(stored.expiresAt) < new Date()) {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'Refresh token expired' });
  }

  const user = await userRepo.findByIdSafe(stored.userId);
  if (!user || user.status === 'Suspended' || user.approvalStatus === 'suspended') {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'User unavailable or suspended' });
  }

  const newRaw = crypto.randomBytes(40).toString('hex');
  const newHash = hashToken(newRaw);
  await refreshTokenRepo.markRotated(tokenHash, newHash);
  await refreshTokenRepo.create({
    tokenHash: newHash,
    userId: user.id,
    familyId: stored.familyId,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  setRefreshCookie(res, newRaw);

  const accessToken = generateToken(user);
  const subscription = await ensureOrgSubscription(user.orgId || user.organizationId || DEFAULT_ORG_ID);
  return res.json({
    success: true,
    token: accessToken,
    user: sanitizeUser(user),
    permissions: getUserPermissions(user, subscription),
    subscription,
    rolePortal: ROLE_PORTAL[user.role] || '/learn',
  });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawToken) {
    const stored = await refreshTokenRepo.findByTokenHash(hashToken(rawToken));
    if (stored) {
      await refreshTokenRepo.revokeFamily(stored.familyId);
    }
  }
  clearRefreshCookie(res);
  return res.json({ success: true });
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticateToken, async (req, res) => {
  const safeUser = sanitizeUser(req.user);
  return res.json({
    authenticated: true,
    user: safeUser,
    permissions: req.permissions || getUserPermissions(req.user, req.subscription),
    subscription: req.subscription || null,
    scope: req.scope || null,
    rolePortal: ROLE_PORTAL[safeUser.role] || '/learn',
  });
});

/**
 * GET /api/auth/users (Permission: org.users.read + institution scope filter)
 */
router.get('/users', authenticateToken, requirePermission('org.users.read'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'user');
  const users = await userRepo.findAllSafe(filter);
  return res.json(users.map(sanitizeUser));
});

/**
 * POST /api/auth/invite (Permission: org.users.invite)
 */
router.post('/invite', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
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

/**
 * PATCH /api/auth/users/:id/role (Permission: org.users.role)
 */
router.patch('/users/:id/role', authenticateToken, requirePermission('org.users.role'), async (req, res) => {
  const { newRole } = req.body;
  if (!ALL_ROLES.includes(newRole)) {
    return res.status(400).json({
      error: 'Invalid Role',
      message: `Role must be one of: [${ALL_ROLES.join(', ')}]`,
    });
  }

  const existing = await userRepo.findByIdSafe(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (!canAccess(req.scope, existing, 'user')) {
    return res.status(403).json({ error: 'Forbidden: User belongs to another institution' });
  }
  if (existing.id === req.user.id && newRole !== existing.role) {
    return res.status(400).json({
      error: 'Cannot change your own administrator role',
    });
  }

  const roleSyncUpdates = { role: newRole };
  if (newRole === 'teacher') {
    roleSyncUpdates.approvalStatus = existing.approvalStatus === 'suspended' ? 'suspended' : 'active';
    roleSyncUpdates.status = roleSyncUpdates.approvalStatus === 'suspended' ? 'Suspended' : 'Active';
    roleSyncUpdates.teacherRights =
      existing.teacherRights && typeof existing.teacherRights === 'object'
        ? { ...DEFAULT_ACTIVE_TEACHER_RIGHTS, ...existing.teacherRights }
        : { ...DEFAULT_ACTIVE_TEACHER_RIGHTS };
  } else if (newRole === 'admin') {
    roleSyncUpdates.approvalStatus = 'active';
    roleSyncUpdates.status = 'Active';
  }

  const updated = await userRepo.updateById(req.params.id, roleSyncUpdates);
  await auditRepo.record({
    event: 'Role Elevation / Update',
    details: `${req.user.email} changed ${existing.email || existing.username} role from [${existing.role}] to [${newRole}]`,
    actor: req.user.email,
    actorRole: req.user.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    message: `User role updated successfully from ${existing.role} to ${newRole}`,
    user: sanitizeUser(updated),
  });
});

/**
 * POST /api/auth/register
 * Self-serve signup: allows 'learner' (immediately active) or 'teacher' (starts 'pending' without quiz-creation rights until Admin approves).
 * 'admin' cannot be self-assigned.
 */
router.post('/register', async (req, res) => {
  const {
    name,
    email,
    username,
    password,
    role = 'learner',
    department,
    gradeLevel,
    isMinor = false,
  } = req.body;

  const requestedRole = String(role || 'learner').trim();
  if (!['learner', 'teacher'].includes(requestedRole)) {
    return res.status(403).json({
      error: 'Forbidden: Admin accounts require an administrator invitation',
    });
  }

  const minPwLen = requestedRole === 'learner' && isMinor ? 6 : 8;
  if (!password || String(password).length < minPwLen) {
    return res.status(400).json({ error: `Password (min ${minPwLen} characters) is required` });
  }
  if (!email && !(requestedRole === 'learner' && username)) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  const normalizedEmail = email ? String(email).trim().toLowerCase() : undefined;
  const normalizedUsername = username ? String(username).trim().toLowerCase() : undefined;

  if (normalizedEmail) {
    const existing = await userRepo.findByIdentifier(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
  }
  if (normalizedUsername) {
    const existingUser = await userRepo.findByUsername(normalizedUsername);
    if (existingUser) {
      return res.status(409).json({ error: 'This username is already taken' });
    }
  }

  const newUserId = 'usr_' + crypto.randomBytes(4).toString('hex');
  const displayName = String(name || normalizedUsername || 'Quizbee User').slice(0, 80);

  const campusOrg = await organizationRepo.findById(DEFAULT_ORG_ID);
  const resolvedOrgName = campusOrg?.name || 'Oakridge College & High School';
  const subscription = campusOrg?.subscription || createInitialSubscription('pro');

  // New teachers start pending until they activate the Free Starter Pack, buy a plan via Razorpay, or are approved by Admin
  const isTeacher = requestedRole === 'teacher';
  const approvalStatus = isTeacher ? 'pending' : 'active';
  const teacherRights = isTeacher ? { ...DEFAULT_PENDING_TEACHER_RIGHTS } : undefined;

  const newUser = await userRepo.create({
    id: newUserId,
    name: displayName,
    email: normalizedEmail,
    username: normalizedUsername,
    password: String(password),
    role: requestedRole,
    approvalStatus,
    teacherRights,
    hasUsedFreePlan: false,
    orgId: DEFAULT_ORG_ID,
    organizationId: DEFAULT_ORG_ID,
    organizationName: resolvedOrgName,
    gradeLevel,
    isMinor: Boolean(isMinor),
    department: isTeacher ? department || 'Faculty' : 'General Studies',
    jobTitle: isTeacher ? 'Faculty (Select Plan)' : 'Student',
    status: approvalStatus === 'pending' ? 'Pending Approval' : 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  });

  await auditRepo.record({
    event: 'User Registered',
    details: `New [${requestedRole}] account created (${approvalStatus}): ${newUser.email || newUser.username}`,
    actor: newUser.email || newUser.username,
    actorRole: requestedRole,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const token = generateToken(newUser);
  await issueRefreshSession(res, newUser.id);

  return res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(newUser),
    permissions: getUserPermissions(newUser, subscription),
    subscription,
    rolePortal: ROLE_PORTAL[newUser.role] || '/learn',
  });
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });
  return res.json({
    success: true,
    message: 'If an account matches that email, password reset instructions have been queued.',
  });
});

export default router;

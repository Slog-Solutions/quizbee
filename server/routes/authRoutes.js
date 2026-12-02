import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { userRepo } from '../repositories/userRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { inviteRepo } from '../repositories/inviteRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess } from '../auth/rbac.js';
import { ROLE_PORTAL, ALL_ROLES } from '../../shared/roles.ts';
import { ROLE_PERMISSIONS } from '../../shared/permissions.ts';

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

const sanitizeUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  username: u.username,
  role: u.role,
  avatar: u.avatar,
  orgId: u.orgId || u.organizationId || 'org_acme',
  organizationId: u.organizationId || u.orgId || 'org_acme',
  organizationName: u.organizationName,
  schoolIds: u.schoolIds || [],
  districtId: u.districtId || null,
  gradeLevel: u.gradeLevel,
  isMinor: Boolean(u.isMinor),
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
  await auditRepo.record({
    event: 'User Sign-In',
    details: `${safeUser.name} (${safeUser.email}) authenticated as [${safeUser.role}]`,
    actor: safeUser.email,
    actorRole: safeUser.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    token,
    user: safeUser,
    permissions: ROLE_PERMISSIONS[safeUser.role] || [],
    rolePortal: ROLE_PORTAL[safeUser.role] || '/learn',
  });
});

/**
 * POST /api/auth/refresh
 * Rotates refresh token; revokes whole family if a revoked token is reused.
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

  // Reuse detection!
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
  if (!user) {
    clearRefreshCookie(res);
    return res.status(401).json({ error: 'User no longer exists' });
  }

  // Rotate token in same family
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
  return res.json({
    success: true,
    token: accessToken,
    user: sanitizeUser(user),
    permissions: ROLE_PERMISSIONS[user.role] || [],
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
    permissions: req.permissions || ROLE_PERMISSIONS[safeUser.role] || [],
    scope: req.scope || null,
    rolePortal: ROLE_PORTAL[safeUser.role] || '/learn',
  });
});

/**
 * GET /api/auth/users (Permission: org.users.read + tenant scope filter)
 */
router.get('/users', authenticateToken, requirePermission('org.users.read'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'user');
  const users = await userRepo.findAllSafe(filter);
  return res.json(users.map(sanitizeUser));
});

/**
 * POST /api/auth/invite (Permission: org.users.invite — creates secure time-limited Invite token)
 */
router.post('/invite', authenticateToken, requirePermission('org.users.invite'), async (req, res) => {
  const { name, email, role = 'learner', department = 'Engineering', jobTitle = 'Team Member', schoolId } = req.body;
  if (!email) return res.status(400).json({ error: 'Work or school email is required' });

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!ALL_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }
  if (req.user.role === 'school_admin' && ['admin', 'district_admin'].includes(role)) {
    return res.status(403).json({ error: 'Forbidden: School admins cannot invite district or platform admins' });
  }

  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'User with this email already exists' });
  }

  const rawToken = `inv_${crypto.randomBytes(24).toString('hex')}`;
  const targetSchoolId = schoolId || req.scope.schoolIds?.[0] || null;
  const targetOrgId = targetSchoolId || req.scope.orgId || 'org_acme';

  const invite = await inviteRepo.create({
    id: `inv_${crypto.randomBytes(4).toString('hex')}`,
    tokenHash: hashToken(rawToken),
    email: normalizedEmail,
    name: name || normalizedEmail.split('@')[0].replace('.', ' '),
    role,
    orgId: targetOrgId,
    organizationName: req.user.organizationName || 'Acme Technologies Inc.',
    schoolId: targetSchoolId,
    districtId: req.scope.districtId || null,
    department,
    jobTitle,
    invitedById: req.user.id,
    status: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await auditRepo.record({
    event: 'Member Invited',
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

/**
 * PATCH /api/auth/users/:id/role (Permission: org.users.role + tenant scope check)
 */
router.patch('/users/:id/role', authenticateToken, requirePermission('org.users.role'), async (req, res) => {
  const { newRole } = req.body;
  if (!ALL_ROLES.includes(newRole)) {
    return res.status(400).json({
      error: 'Invalid Role',
      message: `Role must be one of: [${ALL_ROLES.join(', ')}]`,
    });
  }

  if (req.user.role === 'school_admin' && ['admin', 'district_admin'].includes(newRole)) {
    return res.status(403).json({ error: 'Forbidden: Insufficient privilege to assign admin/district role' });
  }

  const existing = await userRepo.findByIdSafe(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (!canAccess(req.scope, existing, 'user')) {
    return res.status(403).json({ error: 'Forbidden: User belongs to another tenant or school' });
  }

  const updated = await userRepo.updateRole(req.params.id, newRole);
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
 * Self-serve signup: allows 'learner', 'teacher' (free), or 'student' ONLY.
 * Privileged roles ('admin', 'school_admin', 'district_admin', 'manager', 'trainer') cannot be self-assigned.
 */
router.post('/register', async (req, res) => {
  const {
    name,
    email,
    username,
    password,
    role = 'learner',
    organizationName,
    department,
    schoolId,
    schoolName,
    gradeLevel,
    isMinor = false,
  } = req.body;

  const requestedRole = String(role || 'learner').trim();
  if (!['learner', 'teacher', 'student'].includes(requestedRole)) {
    return res.status(403).json({
      error: 'Forbidden: Institutional or privileged roles require an invitation or admin approval',
    });
  }

  const minPwLen = requestedRole === 'student' && isMinor ? 6 : 8;
  if (!password || String(password).length < minPwLen) {
    return res.status(400).json({ error: `Password (min ${minPwLen} characters) is required` });
  }
  if (!email && !(requestedRole === 'student' && username)) {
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

  let resolvedOrgId = 'org_acme';
  let resolvedOrgName = organizationName || 'Acme Technologies Inc.';
  let resolvedSchoolIds = [];
  let resolvedDistrictId = undefined;

  if (requestedRole === 'teacher') {
    let schoolDoc = schoolId ? await organizationRepo.findById(schoolId) : null;
    if (!schoolDoc && schoolName && String(schoolName).trim()) {
      schoolDoc = await organizationRepo.create({
        id: `org_sch_${crypto.randomBytes(4).toString('hex')}`,
        name: String(schoolName).trim(),
        type: 'school',
        plan: 'free',
      });
    }
    if (!schoolDoc) {
      resolvedOrgId = `org_sch_ind_${crypto.randomBytes(4).toString('hex')}`;
      resolvedOrgName = String(schoolName || organizationName || 'Independent Educator').trim();
      await organizationRepo.create({
        id: resolvedOrgId,
        name: resolvedOrgName,
        type: 'school',
        plan: 'free',
      });
      resolvedSchoolIds = [resolvedOrgId];
    } else {
      resolvedOrgId = schoolDoc.id;
      resolvedOrgName = schoolDoc.name;
      resolvedSchoolIds = [schoolDoc.id];
      resolvedDistrictId = schoolDoc.parentOrgId || undefined;
    }
  } else if (requestedRole === 'student') {
    resolvedOrgId = schoolId || 'org_oakridge_high';
    resolvedOrgName = schoolName || organizationName || 'Oakridge High School';
    resolvedSchoolIds = [resolvedOrgId];
  }

  const newUser = await userRepo.create({
    id: 'usr_' + crypto.randomBytes(4).toString('hex'),
    name: String(name || normalizedUsername || 'Quizbee User').slice(0, 80),
    email: normalizedEmail,
    username: normalizedUsername,
    password: String(password),
    role: requestedRole,
    orgId: resolvedOrgId,
    organizationId: resolvedOrgId,
    organizationName: resolvedOrgName,
    schoolIds: resolvedSchoolIds,
    districtId: resolvedDistrictId,
    gradeLevel,
    isMinor: Boolean(isMinor),
    department:
      requestedRole === 'teacher'
        ? 'Faculty'
        : requestedRole === 'student'
        ? 'Student'
        : department || 'Engineering',
    jobTitle:
      requestedRole === 'teacher'
        ? 'Educator'
        : requestedRole === 'student'
        ? 'Student'
        : 'Team Member',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  });

  await auditRepo.record({
    event: 'User Registered',
    details: `New [${requestedRole}] account created: ${newUser.email || newUser.username}`,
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
    permissions: ROLE_PERMISSIONS[newUser.role] || [],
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

import express from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { userRepo } from '../repositories/userRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken, requireRoles, generateToken } from '../middleware/auth.js';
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
  role: u.role,
  avatar: u.avatar,
  organizationId: u.organizationId,
  organizationName: u.organizationName,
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
  const user = (await userRepo.findByIdSafe(req.user.id)) || req.user;
  return res.json({
    authenticated: true,
    user: sanitizeUser(user),
    permissions: ROLE_PERMISSIONS[user.role] || [],
    rolePortal: ROLE_PORTAL[user.role] || '/learn',
  });
});

/**
 * GET /api/auth/users (Admin & Manager only)
 */
router.get('/users', authenticateToken, requireRoles('admin', 'manager'), async (req, res) => {
  const users = await userRepo.findAllSafe();
  return res.json(users.map(sanitizeUser));
});

/**
 * POST /api/auth/invite (Admin ONLY)
 */
router.post('/invite', authenticateToken, requireRoles('admin'), async (req, res) => {
  const { name, email, role = 'learner', department = 'Engineering', jobTitle = 'Team Member' } = req.body;
  if (!email) return res.status(400).json({ error: 'Corporate email is required' });

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!ALL_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }

  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'User with this email already exists' });
  }

  const invitedUser = await userRepo.create({
    id: 'usr_' + crypto.randomBytes(4).toString('hex'),
    name: name || normalizedEmail.split('@')[0].replace('.', ' '),
    email: normalizedEmail,
    password: 'Welcome@123', // Hashed automatically by UserSchema pre('save')
    role,
    organizationId: req.user.organizationId || 'org_acme',
    organizationName: req.user.organizationName || 'Acme Technologies Inc.',
    department,
    jobTitle,
    status: 'Pending Invite',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  });

  await auditRepo.record({
    event: 'Member Invited',
    details: `Admin ${req.user.email} invited ${invitedUser.email} as [${role}] in ${department}`,
    actor: req.user.email,
    actorRole: 'admin',
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.status(201).json({ success: true, user: sanitizeUser(invitedUser) });
});

/**
 * PATCH /api/auth/users/:id/role (Admin ONLY)
 */
router.patch('/users/:id/role', authenticateToken, requireRoles('admin'), async (req, res) => {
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

  const updated = await userRepo.updateRole(req.params.id, newRole);
  await auditRepo.record({
    event: 'Role Elevation / Update',
    details: `Admin ${req.user.email} changed ${existing.email} role from [${existing.role}] to [${newRole}]`,
    actor: req.user.email,
    actorRole: 'admin',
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
 * Public signup strictly creates 'learner' (privilege escalation blocked).
 */
router.post('/register', async (req, res) => {
  const { name, email, password, organizationName, department } = req.body;

  if (!email || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Valid email and password (min 8 characters) are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const newUser = await userRepo.create({
    id: 'usr_' + crypto.randomBytes(4).toString('hex'),
    name: String(name || 'Enterprise Learner').slice(0, 80),
    email: normalizedEmail,
    password: String(password),
    role: 'learner',
    organizationName: organizationName || 'Acme Technologies Inc.',
    organizationId: 'org_acme',
    department: department || 'Engineering',
    jobTitle: 'Team Member',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  });

  await auditRepo.record({
    event: 'User Registered',
    details: `New learner account created: ${newUser.email}`,
    actor: newUser.email,
    actorRole: 'learner',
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

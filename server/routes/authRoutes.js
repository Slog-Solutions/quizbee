import express from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles, generateToken } from '../middleware/auth.js';
import { recordAuditEvent } from '../utils/auditStore.js';
import { store } from '../services/dataStore.js';

const router = express.Router();

/**
 * POST /api/auth/login
 * Strict credential check with email / login ID and password
 */
router.post('/login', async (req, res) => {
  const { loginId, email, password } = req.body;
  const identifier = (email || loginId || '').trim().toLowerCase();
  const providedPassword = (password || '').trim();

  if (!identifier || !providedPassword) {
    return res.status(400).json({
      error: 'Missing Credentials',
      message: 'Both Login ID/Email and Password are required.',
    });
  }

  // Find user by email, alternateEmail, loginId, or id
  let user = store.users.find(
    (u) =>
      u.email.toLowerCase() === identifier ||
      (u.alternateEmail && u.alternateEmail.toLowerCase() === identifier) ||
      (u.loginId && u.loginId.toLowerCase() === identifier) ||
      u.id.toLowerCase() === identifier
  );

  // If connected to MongoDB, query database
  if (getDbStatus()) {
    try {
      const dbUser = await User.findOne({
        $or: [{ email: identifier }, { id: identifier }],
      });
      if (dbUser) {
        user = dbUser;
      }
    } catch (err) {
      console.warn('DB lookup failed, using fallback:', err.message);
    }
  }

  if (!user) {
    return res.status(401).json({
      error: 'Invalid Credentials',
      message: 'No account found with the provided Login ID/Email.',
    });
  }

  // Password verification (strict bcrypt check)
  let isPasswordValid = false;
  if (user.passwordHash) {
    isPasswordValid = await bcrypt.compare(providedPassword, user.passwordHash);
  } else if (typeof user.comparePassword === 'function') {
    isPasswordValid = await user.comparePassword(providedPassword);
  }

  if (!isPasswordValid) {
    console.warn(`\x1b[31m[Auth Failed]\x1b[0m Invalid password attempt for: ${identifier}`);
    recordAuditEvent({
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

  // Create JWT token with user's role payload
  const token = generateToken(user);

  // Strip sensitive fields
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    department: user.department,
    jobTitle: user.jobTitle,
  };

  console.log(`\x1b[32m[Auth Success]\x1b[0m ${safeUser.name} (${safeUser.email}) logged in as [${safeUser.role.toUpperCase()}]`);
  recordAuditEvent({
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
    rolePortal: getRoleDefaultPortal(safeUser.role),
  });
});

/**
 * Helper to determine default landing portal for a role
 */
function getRoleDefaultPortal(role) {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'trainer':
      return '/trainer';
    case 'manager':
      return '/manager';
    case 'learner':
      return '/learn';
    default:
      return '/learn';
  }
}

/**
 * GET /api/auth/me
 * Returns current authenticated user and role permissions
 */
router.get('/me', authenticateToken, async (req, res) => {
  const user = store.users.find((u) => u.id === req.user.id) || req.user;
  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    organizationId: user.organizationId,
    organizationName: user.organizationName,
    department: user.department,
    jobTitle: user.jobTitle,
  };

  return res.json({
    authenticated: true,
    user: safeUser,
    permissions: getRolePermissions(safeUser.role),
    rolePortal: getRoleDefaultPortal(safeUser.role),
  });
});

/**
 * Permissions matrix for RBAC
 */
function getRolePermissions(role) {
  return {
    canAccessAdminPortal: role === 'admin',
    canManageBilling: role === 'admin',
    canManageOrganizationMembers: role === 'admin',
    canChangeUserRoles: role === 'admin',
    canCreateContent: role === 'admin' || role === 'trainer',
    canUseAiStudio: role === 'admin' || role === 'trainer',
    canEditQuizzesAndLessons: role === 'admin' || role === 'trainer',
    canHostLiveSessions: role === 'admin' || role === 'trainer',
    canViewTeamCompliance: role === 'admin' || role === 'trainer' || role === 'manager',
    canAssignActivitiesToTeam: role === 'admin' || role === 'manager',
    canExportAuditCsv: role === 'admin' || role === 'trainer' || role === 'manager',
    canParticipateInActivities: true,
  };
}

/**
 * GET /api/auth/users
 * Protected: Admin and Manager only
 */
router.get('/users', authenticateToken, requireRoles('admin', 'manager'), async (req, res) => {
  if (getDbStatus()) {
    try {
      const users = await User.find({}, '-password -passwordHash');
      if (users && users.length > 0) return res.json(users);
    } catch {}
  }

  const safeUsers = store.users.map((u) => ({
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
  }));

  return res.json(safeUsers);
});

/**
 * POST /api/auth/invite
 * Protected: Admin ONLY (Invite member with explicit role & department)
 */
router.post('/invite', authenticateToken, requireRoles('admin'), async (req, res) => {
  const { name, email, role = 'learner', department = 'Engineering', jobTitle = 'Team Member' } = req.body;
  if (!email) return res.status(400).json({ error: 'Corporate email is required' });

  const normalizedEmail = String(email).trim().toLowerCase();
  const validRoles = ['admin', 'trainer', 'manager', 'learner'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified' });
  }

  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'User with this email already exists' });
  }

  const tempPasswordHash = await bcrypt.hash('Welcome@123', 10);
  const invitedUser = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    name: name || normalizedEmail.split('@')[0].replace('.', ' '),
    email: normalizedEmail,
    passwordHash: tempPasswordHash,
    role,
    organizationId: req.user.organizationId || 'org_acme',
    organizationName: req.user.organizationName || 'Acme Technologies Inc.',
    department,
    jobTitle,
    status: 'Pending Invite',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  };

  store.users.push(invitedUser);

  recordAuditEvent({
    event: 'Member Invited',
    details: `Admin ${req.user.email} invited ${invitedUser.email} as [${role}] in ${department}`,
    actor: req.user.email,
    actorRole: 'admin',
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.status(201).json({
    success: true,
    user: {
      id: invitedUser.id,
      name: invitedUser.name,
      email: invitedUser.email,
      role: invitedUser.role,
      department: invitedUser.department,
      jobTitle: invitedUser.jobTitle,
      status: invitedUser.status,
      avatar: invitedUser.avatar,
    },
  });
});

/**
 * PATCH /api/auth/users/:id/role
 * Protected: Admin ONLY (Role promotion/demotion)
 */
router.patch('/users/:id/role', authenticateToken, requireRoles('admin'), async (req, res) => {
  const { newRole } = req.body;
  const validRoles = ['admin', 'trainer', 'manager', 'learner'];

  if (!validRoles.includes(newRole)) {
    return res.status(400).json({
      error: 'Invalid Role',
      message: `Role must be one of: [${validRoles.join(', ')}]`,
    });
  }

  const user = store.users.find((u) => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const oldRole = user.role;
  user.role = newRole;

  if (getDbStatus()) {
    try {
      await User.findOneAndUpdate({ id: req.params.id }, { role: newRole });
    } catch {}
  }

  console.log(`\x1b[33m[RBAC Role Changed]\x1b[0m Admin ${req.user.email} updated user ${user.email} from ${oldRole} -> ${newRole}`);
  recordAuditEvent({
    event: 'Role Elevation / Update',
    details: `Admin ${req.user.email} changed ${user.email} role from [${oldRole}] to [${newRole}]`,
    actor: req.user.email,
    actorRole: 'admin',
    status: 'success',
    ip: req.ip || 'unknown',
  });

  return res.json({
    success: true,
    message: `User role updated successfully from ${oldRole} to ${newRole}`,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

/**
 * POST /api/auth/register
 * Security: Public registration ALWAYS assigns 'learner' role to prevent privilege escalation.
 */
router.post('/register', async (req, res) => {
  const { name, email, password, organizationName, department } = req.body;

  if (!email || !password || String(password).length < 8) {
    return res.status(400).json({ error: 'Valid email and password (min 8 characters) are required' });
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    name: String(name || 'Enterprise Learner').slice(0, 80),
    email: normalizedEmail,
    passwordHash,
    role: 'learner', // Strict least-privilege default
    organizationName: organizationName || 'Acme Technologies Inc.',
    organizationId: 'org_acme',
    department: department || 'Engineering',
    jobTitle: 'Team Member',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  };

  store.users.push(newUser);

  if (getDbStatus()) {
    try {
      await User.create({ ...newUser, password });
    } catch {}
  }

  recordAuditEvent({
    event: 'User Registered',
    details: `New learner account created: ${newUser.email}`,
    actor: newUser.email,
    actorRole: 'learner',
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const token = generateToken(newUser);
  return res.status(201).json({
    success: true,
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      avatar: newUser.avatar,
      organizationId: newUser.organizationId,
      organizationName: newUser.organizationName,
      department: newUser.department,
      jobTitle: newUser.jobTitle,
    },
    rolePortal: getRoleDefaultPortal(newUser.role),
  });
});

/**
 * POST /api/auth/forgot-password
 * Returns generic response to prevent account enumeration
 */
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });
  return res.json({
    success: true,
    message: 'If an account matches that email, password reset instructions have been queued.',
  });
});

export default router;

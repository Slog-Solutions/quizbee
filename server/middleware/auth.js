import jwt from 'jsonwebtoken';
import { userRepo } from '../repositories/userRepo.js';
import { requirePermission, requireRoles, resolveScope, getUserPermissions } from '../auth/rbac.js';
import { ensureOrgSubscription } from '../services/planService.js';

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable must be set in production.');
  }
  return 'quizbee_dev_only_secret_do_not_use_in_prod';
};

export const verifyTokenValue = (token) => {
  return jwt.verify(token, getJwtSecret());
};

/**
 * Middleware: Verify Bearer JWT token AND resolve authoritative DB user, scope, and permissions.
 * Permissions are ALWAYS computed on the server, never trusted from the JWT payload.
 */
export const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({
      error: 'Authentication Required',
      message: 'No authorization token provided. Please log in with your credentials.',
    });
  }

  let decoded;
  try {
    decoded = verifyTokenValue(token);
  } catch {
    return res.status(401).json({
      error: 'Invalid or Expired Token',
      message: 'Your authentication session has expired or is invalid. Please sign in again.',
    });
  }

  if (decoded.type === 'player') {
    return res.status(401).json({
      error: 'Invalid Token Type',
      message: 'Player tokens cannot access authenticated user endpoints.',
    });
  }

  const dbUser = await userRepo.findByIdSafe(decoded.id);
  if (!dbUser) {
    return res.status(401).json({
      error: 'Account Not Found',
      message: 'User account no longer exists. Please sign in again.',
    });
  }
  if (dbUser.status === 'Suspended' || dbUser.approvalStatus === 'suspended') {
    return res.status(403).json({
      error: 'Account Suspended',
      message: 'Your campus account has been suspended by an administrator.',
    });
  }

  const orgId = dbUser.orgId || dbUser.organizationId || 'org_campus';
  const orgSubscription = await ensureOrgSubscription(orgId);

  req.user = {
    ...dbUser,
    orgId,
    organizationId: dbUser.organizationId || dbUser.orgId || 'org_campus',
    approvalStatus: dbUser.approvalStatus || 'active',
  };
  req.subscription = orgSubscription;
  req.permissions = getUserPermissions(dbUser, orgSubscription);
  req.scope = await resolveScope(dbUser);
  next();
};

export { requireRoles, requirePermission };

/**
 * Generate short-lived (15m) access JWT token
 */
export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      orgId: user.orgId || user.organizationId || 'org_campus',
      organizationId: user.organizationId || user.orgId || 'org_campus',
    },
    getJwtSecret(),
    { expiresIn: '15m' }
  );
};

/**
 * Generate live session playerToken carrying { type: 'player', code, pid, userId }
 */
export const generatePlayerToken = ({ code, pid, userId = null }) => {
  return jwt.sign(
    {
      type: 'player',
      code: String(code || '').toUpperCase(),
      pid,
      userId,
    },
    getJwtSecret(),
    { expiresIn: '12h' }
  );
};

export const verifyPlayerToken = (token) => {
  const decoded = verifyTokenValue(token);
  if (!decoded || decoded.type !== 'player' || !decoded.code || !decoded.pid) {
    throw new Error('Invalid playerToken payload');
  }
  return decoded;
};

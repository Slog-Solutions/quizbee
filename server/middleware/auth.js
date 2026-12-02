import jwt from 'jsonwebtoken';
import { auditRepo } from '../repositories/auditRepo.js';
import { hasPermission } from '../../shared/permissions.ts';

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
 * Middleware: Verify Bearer JWT token from Authorization header
 */
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({
      error: 'Authentication Required',
      message: 'No authorization token provided. Please log in with your credentials.',
    });
  }

  try {
    const decoded = verifyTokenValue(token);
    if (decoded.type === 'player') {
      return res.status(401).json({
        error: 'Invalid Token Type',
        message: 'Player tokens cannot access authenticated user endpoints.',
      });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({
      error: 'Invalid or Expired Token',
      message: 'Your authentication session has expired or is invalid. Please sign in again.',
    });
  }
};

/**
 * Middleware: Require one or more specific roles (RBAC)
 */
export const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication is required before checking role permissions.',
      });
    }

    const userRole = req.user.role;
    if (!allowedRoles.includes(userRole)) {
      auditRepo
        .record({
          event: 'RBAC Access Denied',
          details: `${req.user.email} (${userRole}) blocked from ${req.method} ${req.originalUrl}`,
          actor: req.user.email,
          actorRole: userRole,
          status: 'warning',
          ip: req.ip || 'unknown',
        })
        .catch(() => {});

      return res.status(403).json({
        error: 'Access Denied: Insufficient Role Permissions',
        message: `Your account role (${userRole}) is not authorized to access this resource.`,
        currentRole: userRole,
        requiredRoles: allowedRoles,
      });
    }

    next();
  };
};

/**
 * Middleware: Require one or more permissions from shared/permissions.ts
 */
export const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication is required.',
      });
    }

    const allowed = requiredPermissions.every((perm) => hasPermission(req.user.role, perm));
    if (!allowed) {
      auditRepo
        .record({
          event: 'Permission Denied',
          details: `${req.user.email} (${req.user.role}) missing [${requiredPermissions.join(', ')}] for ${req.originalUrl}`,
          actor: req.user.email,
          actorRole: req.user.role,
          status: 'warning',
          ip: req.ip || 'unknown',
        })
        .catch(() => {});

      return res.status(403).json({
        error: 'Access Denied: Insufficient Permissions',
        requiredPermissions,
        currentRole: req.user.role,
      });
    }

    next();
  };
};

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
      organizationId: user.organizationId || 'org_acme',
      organizationName: user.organizationName || 'Acme Technologies Inc.',
      department: user.department || 'People & L&D',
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

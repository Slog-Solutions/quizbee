import jwt from 'jsonwebtoken';
import { recordAuditEvent } from '../utils/auditStore.js';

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
    req.user = decoded; // { id, email, role, organizationId, name }
    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or Expired Token',
      message: 'Your authentication session has expired or is invalid. Please sign in again.',
    });
  }
};

/**
 * Middleware: Require one or more specific roles (RBAC)
 * e.g. requireRoles('admin', 'trainer')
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
      console.warn(`\x1b[31m[RBAC Denied]\x1b[0m User ${req.user.email} (Role: ${userRole}) attempted accessing route requiring: [${allowedRoles.join(', ')}]`);
      recordAuditEvent({
        event: 'RBAC Access Denied',
        details: `${req.user.email} (${userRole}) blocked from ${req.method} ${req.originalUrl}`,
        actor: req.user.email,
        actorRole: userRole,
        status: 'warning',
        ip: req.ip || 'unknown',
      });
      return res.status(403).json({
        error: 'Access Denied: Insufficient Role Permissions',
        message: `Your account role (${userRole}) is not authorized to access this resource. Required role(s): [${allowedRoles.join(', ')}]`,
        currentRole: userRole,
        requiredRoles: allowedRoles,
      });
    }

    next();
  };
};

/**
 * Helper to generate JWT token for a user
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
    },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
};

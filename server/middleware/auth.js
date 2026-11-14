import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'quizbee_super_secure_jwt_secret_token_2026';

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
    const decoded = jwt.verify(token, JWT_SECRET);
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
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

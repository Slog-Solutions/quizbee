import { auditRepo } from '../repositories/auditRepo.js';
import { computeEffectivePermissions } from '../../shared/permissions.ts';
import { ALL_ROLES } from '../../shared/roles.ts';

export const DEFAULT_ORG_ID = 'org_campus';

export function getUserPermissions(user, subscription = null) {
  if (!user?.role) return [];
  return computeEffectivePermissions(
    subscription ? { ...user, subscription } : user
  );
}

/**
 * Resolves authoritative institution scope from DB user state.
 */
export async function resolveScope(user) {
  if (!user) return null;
  const role = user.role;
  const orgId = user.orgId || user.organizationId || DEFAULT_ORG_ID;
  const approvalStatus = user.approvalStatus || 'active';

  return {
    userId: user.id,
    role,
    approvalStatus,
    orgId,
  };
}

/**
 * Computes MongoDB filter scoped to caller's role & institution boundaries.
 */
export function scopeFilter(scope, entity) {
  if (!scope) return { id: '__forbidden__' };
  const role = scope.role;
  const orgMatch = { $or: [{ orgId: scope.orgId }, { organizationId: scope.orgId }] };

  if (role === 'admin') {
    if (entity === 'organization') return { id: scope.orgId };
    return orgMatch;
  }

  if (role === 'teacher') {
    if (scope.approvalStatus === 'pending' || scope.approvalStatus === 'suspended') {
      if (entity === 'user') return { id: scope.userId };
      if (entity === 'organization') return { id: scope.orgId };
      if (entity === 'resource') return { status: 'published', visibility: { $in: ['public', 'verified'] } };
      return { id: '__forbidden__' };
    }

    if (entity === 'class') {
      return {
        archived: { $ne: true },
        ...orgMatch,
        $or: [{ ownerId: scope.userId }, { coTeacherIds: scope.userId }],
      };
    }
    if (entity === 'resource' || entity === 'collection') {
      return {
        $or: [
          { ownerId: scope.userId },
          { visibility: { $in: ['public', 'verified', 'org'] }, ...orgMatch },
        ],
      };
    }
    if (entity === 'course') {
      return orgMatch;
    }
    if (entity === 'session' || entity === 'report') {
      return { hostId: scope.userId };
    }
    if (entity === 'assignment') {
      return { assignedById: scope.userId };
    }
    if (entity === 'user') {
      return { role: 'learner', ...orgMatch };
    }
    if (entity === 'organization') {
      return { id: scope.orgId };
    }
    if (entity === 'invite') {
      return { invitedById: scope.userId };
    }
    return orgMatch;
  }

  if (role === 'learner') {
    if (entity === 'class') {
      return { archived: { $ne: true }, 'roster.userId': scope.userId };
    }
    if (entity === 'resource') {
      return {
        status: 'published',
        $or: [
          { visibility: { $in: ['public', 'verified', 'org', 'class'] }, ...orgMatch },
          { visibility: { $exists: false }, ...orgMatch },
        ],
      };
    }
    if (entity === 'collection') {
      return { visibility: { $in: ['public', 'verified', 'org'] }, ...orgMatch };
    }
    if (entity === 'course') {
      return { status: 'published', ...orgMatch };
    }
    if (entity === 'assignment') {
      return { assigneeId: scope.userId };
    }
    if (entity === 'user') {
      return { id: scope.userId };
    }
    if (entity === 'organization') {
      return { id: scope.orgId };
    }
    return { id: '__forbidden__' };
  }

  return { id: '__forbidden__' };
}

/**
 * Authorizes access to a single resolved document according to institution + role scope.
 */
export function canAccess(scope, doc, entity) {
  if (!scope || !doc) return false;
  const role = scope.role;
  const docOrg = doc.orgId || doc.organizationId || DEFAULT_ORG_ID;

  if (docOrg !== scope.orgId && !(doc.visibility === 'public' || doc.visibility === 'verified')) {
    if (entity === 'organization' && doc.id === scope.orgId) return true;
    return false;
  }

  if (role === 'admin') {
    if (entity === 'organization') return doc.id === scope.orgId;
    return docOrg === scope.orgId;
  }

  if (role === 'teacher') {
    if (scope.approvalStatus === 'pending' || scope.approvalStatus === 'suspended') {
      if (entity === 'resource') {
        return doc.status === 'published' && (doc.visibility === 'public' || doc.visibility === 'verified');
      }
      return doc.id === scope.userId || doc.userId === scope.userId;
    }

    if (entity === 'class') {
      return (
        doc.ownerId === scope.userId ||
        (Array.isArray(doc.coTeacherIds) && doc.coTeacherIds.includes(scope.userId))
      );
    }
    if (entity === 'resource' || entity === 'collection') {
      if (doc.ownerId === scope.userId) return true;
      if (['public', 'verified', 'org'].includes(doc.visibility)) return true;
      return false;
    }
    if (entity === 'session' || entity === 'report') {
      return doc.hostId === scope.userId;
    }
    if (entity === 'assignment') {
      return doc.assignedById === scope.userId;
    }
    if (entity === 'course') {
      return docOrg === scope.orgId;
    }
    return doc.userId === scope.userId || doc.id === scope.userId || doc.role === 'learner';
  }

  if (role === 'learner') {
    if (entity === 'class') {
      return Array.isArray(doc.roster) && doc.roster.some((r) => r.userId === scope.userId);
    }
    if (entity === 'resource') {
      if (doc.status !== 'published') return false;
      if (!doc.visibility || ['public', 'verified', 'org', 'class'].includes(doc.visibility)) {
        return true;
      }
      return false;
    }
    if (entity === 'collection') {
      return ['public', 'verified', 'org'].includes(doc.visibility);
    }
    if (entity === 'course') {
      return doc.status === 'published' && docOrg === scope.orgId;
    }
    if (entity === 'assignment') {
      return doc.assigneeId === scope.userId;
    }
    return doc.userId === scope.userId || doc.id === scope.userId;
  }

  return false;
}

export const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication is required.',
      });
    }

    const effectivePermissions = Array.isArray(req.permissions)
      ? req.permissions
      : getUserPermissions(req.user);

    const allowed = requiredPermissions.every((perm) => effectivePermissions.includes(perm));
    if (!allowed) {
      auditRepo
        .record({
          event: 'Permission Denied',
          details: `${req.user.email || req.user.username || req.user.id} (${req.user.role}) missing [${requiredPermissions.join(', ')}] for ${req.originalUrl}`,
          actor: req.user.email || req.user.username || req.user.id,
          actorRole: req.user.role,
          status: 'warning',
          ip: req.ip || 'unknown',
        })
        .catch(() => {});

      return res.status(403).json({
        error: 'Access Denied: Insufficient Permissions',
        message:
          req.user.role === 'teacher'
            ? 'Your teacher account does not have authorization for this action. Contact your Administrator.'
            : 'You do not have permission to perform this action.',
        requiredPermissions,
        currentRole: req.user.role,
      });
    }

    next();
  };
};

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
          details: `${req.user.email || req.user.username || req.user.id} (${userRole}) blocked from ${req.method} ${req.originalUrl}`,
          actor: req.user.email || req.user.username || req.user.id,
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

const ALLOWED_VISIBILITIES = new Set(['private', 'class', 'org', 'public', 'verified']);
const TENANT_PROTECTED_KEYS = [
  'id',
  '_id',
  'ownerId',
  'ownerName',
  'orgId',
  'organizationId',
  'schoolId',
  'districtId',
  'createdAt',
  'updatedAt',
];

export function stripProtectedTenantFields(body = {}) {
  const clean = { ...(body || {}) };
  for (const key of TENANT_PROTECTED_KEYS) {
    delete clean[key];
  }
  return clean;
}

export function resolveTenantPlacement(scope, body = {}, options = {}) {
  const { validateVisibility = false, defaultVisibility = 'org' } = options;

  if (!scope) {
    return { ok: false, status: 403, error: 'Forbidden: Missing institution scope' };
  }

  const reqOrgId = body?.orgId;
  const reqOrganizationId = body?.organizationId;
  const reqVisibility = body?.visibility;

  if (
    (reqOrgId && reqOrgId !== scope.orgId) ||
    (reqOrganizationId && reqOrganizationId !== scope.orgId)
  ) {
    return { ok: false, status: 403, error: 'Forbidden: Organization outside your institution scope' };
  }

  if (validateVisibility && reqVisibility !== undefined) {
    if (!ALLOWED_VISIBILITIES.has(reqVisibility)) {
      return { ok: false, status: 403, error: 'Forbidden: Invalid resource visibility level' };
    }
    if (reqVisibility === 'verified' && scope.role !== 'admin') {
      return { ok: false, status: 403, error: 'Forbidden: Only administrators can mark verified resources' };
    }
  }

  return {
    ok: true,
    orgId: scope.orgId,
    organizationId: scope.orgId,
    visibility: reqVisibility || defaultVisibility,
  };
}

export const VALID_ROLE_SET = new Set(ALL_ROLES);

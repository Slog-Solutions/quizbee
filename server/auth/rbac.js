import { auditRepo } from '../repositories/auditRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { hasPermission, ROLE_PERMISSIONS } from '../../shared/permissions.ts';
import { CORPORATE_ROLES, EDUCATION_ROLES } from '../../shared/roles.ts';

const CORPORATE_ROLE_SET = new Set(CORPORATE_ROLES);
const EDUCATION_ROLE_SET = new Set(EDUCATION_ROLES);

export function getUserPermissions(user) {
  if (!user?.role) return [];
  return ROLE_PERMISSIONS[user.role] || [];
}

/**
 * Resolves authoritative tenant/organization/school/district scope from DB user state.
 */
export async function resolveScope(user) {
  if (!user) return null;
  const role = user.role;
  const track = EDUCATION_ROLE_SET.has(role) ? 'education' : 'corporate';
  const orgId = user.orgId || user.organizationId || 'org_acme';
  const implicitSchoolIds =
    role === 'school_admin' ||
    role === 'teacher' ||
    (role === 'student' && !String(orgId).startsWith('org_stu_ind_'))
      ? [orgId]
      : [];
  const schoolIds = [...new Set([...(user.schoolIds || []), ...implicitSchoolIds].filter(Boolean))];
  const districtId = user.districtId || (role === 'district_admin' ? orgId : null);

  let childSchoolIds = [];
  if (role === 'district_admin' && districtId) {
    const children = await organizationRepo.findChildSchools(districtId);
    childSchoolIds = children.map((s) => s.id);
  }

  return {
    userId: user.id,
    role,
    track,
    orgId,
    schoolIds,
    districtId,
    childSchoolIds,
  };
}

/**
 * Computes MongoDB filter scoped to caller's role & tenancy boundaries.
 */
export function scopeFilter(scope, entity) {
  if (!scope) return { id: '__forbidden__' };
  const role = scope.role;

  // Cross-track boundary: corporate never reads education classes; education never reads corporate groups
  if (scope.track === 'corporate') {
    if (entity === 'class') return { id: '__forbidden__' };
    if (entity === 'organization') return { id: scope.orgId };
    if (entity === 'group') return { orgId: scope.orgId };

    const orgMatch = { $or: [{ orgId: scope.orgId }, { organizationId: scope.orgId }] };
    if (entity === 'resource' && role === 'learner') {
      return { status: 'published', ...orgMatch };
    }
    return orgMatch;
  }

  // Education track scoping
  if (entity === 'group') return { id: '__forbidden__' };

  if (role === 'teacher') {
    if (entity === 'class') {
      return {
        archived: { $ne: true },
        $or: [{ ownerId: scope.userId }, { coTeacherIds: scope.userId }],
      };
    }
    if (entity === 'resource' || entity === 'collection') {
      const visibilityOrs = [
        { ownerId: scope.userId },
        { visibility: { $in: ['public', 'verified'] } },
      ];
      if (scope.schoolIds.length > 0) {
        visibilityOrs.push({ visibility: 'school', schoolId: { $in: scope.schoolIds } });
      }
      if (scope.districtId) {
        visibilityOrs.push({ visibility: 'district', districtId: scope.districtId });
      }
      return { $or: visibilityOrs };
    }
    if (entity === 'course') {
      const ors = [{ orgId: scope.orgId }];
      if (scope.schoolIds.length > 0) ors.push({ schoolId: { $in: scope.schoolIds } });
      return { $or: ors };
    }
    if (entity === 'session' || entity === 'report') {
      return { hostId: scope.userId };
    }
    if (entity === 'user') return { id: scope.userId };
    if (entity === 'organization') return { id: { $in: scope.schoolIds } };
    if (entity === 'invite') return { invitedById: scope.userId };
  }

  if (role === 'student') {
    if (entity === 'class') {
      return { archived: { $ne: true }, 'roster.userId': scope.userId };
    }
    if (entity === 'resource' || entity === 'collection') {
      const ors = [{ visibility: { $in: ['public', 'verified'] } }];
      if (scope.schoolIds.length > 0) ors.push({ schoolId: { $in: scope.schoolIds } });
      if (scope.districtId) ors.push({ districtId: scope.districtId });
      return entity === 'resource' ? { status: 'published', $or: ors } : { $or: ors };
    }
    if (entity === 'user') return { id: scope.userId };
    return { id: '__forbidden__' };
  }

  if (role === 'school_admin') {
    const ids = scope.schoolIds;
    if (ids.length === 0) return { id: '__forbidden__' };
    if (entity === 'organization') return { id: { $in: ids } };
    if (entity === 'user') {
      return { $or: [{ orgId: { $in: ids } }, { schoolIds: { $in: ids } }] };
    }
    if (entity === 'resource' || entity === 'collection') {
      return {
        $or: [
          { schoolId: { $in: ids } },
          { orgId: { $in: ids } },
          { visibility: { $in: ['public', 'verified'] } },
        ],
      };
    }
    return { $or: [{ schoolId: { $in: ids } }, { orgId: { $in: ids } }] };
  }

  if (role === 'district_admin') {
    const allIds = [...new Set([scope.districtId, ...scope.childSchoolIds].filter(Boolean))];
    if (allIds.length === 0) return { id: '__forbidden__' };
    if (entity === 'organization') {
      return { $or: [{ id: scope.districtId }, { parentOrgId: scope.districtId }] };
    }
    if (entity === 'user') {
      return {
        $or: [
          { districtId: scope.districtId },
          { orgId: { $in: allIds } },
          { schoolIds: { $in: allIds } },
        ],
      };
    }
    if (entity === 'resource' || entity === 'collection') {
      return {
        $or: [
          { districtId: scope.districtId },
          { schoolId: { $in: allIds } },
          { orgId: { $in: allIds } },
          { visibility: { $in: ['public', 'verified'] } },
        ],
      };
    }
    return {
      $or: [
        { districtId: scope.districtId },
        { schoolId: { $in: allIds } },
        { orgId: { $in: allIds } },
      ],
    };
  }

  return { id: '__forbidden__' };
}

/**
 * Authorizes access to a single resolved document according to tenant + role scope.
 */
export function canAccess(scope, doc, entity) {
  if (!scope || !doc) return false;
  const role = scope.role;

  if (scope.track === 'corporate') {
    if (entity === 'class') return false;
    const docOrg = doc.orgId || doc.organizationId || 'org_acme';
    if (docOrg !== scope.orgId) return false;
    if (entity === 'resource' && role === 'learner' && doc.status !== 'published') return false;
    return true;
  }

  // Education track
  if (entity === 'group') return false;

  if (role === 'teacher') {
    if (entity === 'class') {
      return (
        doc.ownerId === scope.userId ||
        (Array.isArray(doc.coTeacherIds) && doc.coTeacherIds.includes(scope.userId))
      );
    }
    if (entity === 'resource' || entity === 'collection') {
      if (doc.ownerId === scope.userId) return true;
      if (doc.visibility === 'public' || doc.visibility === 'verified') return true;
      if (doc.visibility === 'school' && doc.schoolId && scope.schoolIds.includes(doc.schoolId)) {
        return true;
      }
      if (doc.visibility === 'district' && doc.districtId && doc.districtId === scope.districtId) {
        return true;
      }
      return false;
    }
    if (entity === 'session' || entity === 'report') {
      return doc.hostId === scope.userId;
    }
    if (entity === 'course') {
      return (doc.schoolId && scope.schoolIds.includes(doc.schoolId)) || doc.orgId === scope.orgId;
    }
    return doc.userId === scope.userId || doc.id === scope.userId;
  }

  if (role === 'student') {
    if (entity === 'class') {
      return Array.isArray(doc.roster) && doc.roster.some((r) => r.userId === scope.userId);
    }
    if (entity === 'resource' || entity === 'collection') {
      if (entity === 'resource' && doc.status !== 'published') return false;
      if (doc.visibility === 'public' || doc.visibility === 'verified') return true;
      if (doc.schoolId && scope.schoolIds.includes(doc.schoolId)) return true;
      if (doc.districtId && doc.districtId === scope.districtId) return true;
      return false;
    }
    return doc.userId === scope.userId || doc.id === scope.userId;
  }

  if (role === 'school_admin') {
    if ((entity === 'resource' || entity === 'collection') && (doc.visibility === 'public' || doc.visibility === 'verified')) {
      return true;
    }
    const docOrg = doc.schoolId || doc.orgId || doc.organizationId;
    if (docOrg && scope.schoolIds.includes(docOrg)) return true;
    if (Array.isArray(doc.schoolIds) && doc.schoolIds.some((id) => scope.schoolIds.includes(id))) {
      return true;
    }
    return false;
  }

  if (role === 'district_admin') {
    const allIds = [...new Set([scope.districtId, ...scope.childSchoolIds].filter(Boolean))];
    if ((entity === 'resource' || entity === 'collection') && (doc.visibility === 'public' || doc.visibility === 'verified')) {
      return true;
    }
    if (doc.districtId && doc.districtId === scope.districtId) return true;
    if (doc.parentOrgId && doc.parentOrgId === scope.districtId) return true;
    const docOrg = doc.schoolId || doc.orgId || doc.organizationId || doc.id;
    if (docOrg && allIds.includes(docOrg)) return true;
    if (Array.isArray(doc.schoolIds) && doc.schoolIds.some((id) => allIds.includes(id))) {
      return true;
    }
    return false;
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

    const allowed = requiredPermissions.every((perm) => hasPermission(req.user.role, perm));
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

const CORPORATE_VISIBILITIES = new Set(['private', 'org']);
const EDUCATION_VISIBILITIES = new Set(['private', 'class', 'school', 'district', 'public', 'verified']);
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

/**
 * Strips server-controlled identity/tenant fields from client update payloads.
 */
export function stripProtectedTenantFields(body = {}) {
  const clean = { ...(body || {}) };
  for (const key of TENANT_PROTECTED_KEYS) {
    delete clean[key];
  }
  return clean;
}

/**
 * Derives authoritative orgId/schoolId/districtId/visibility strictly from req.scope
 * and rejects any client-supplied cross-tenant IDs or unauthorized visibility levels.
 */
export function resolveTenantPlacement(scope, body = {}, options = {}) {
  const {
    validateVisibility = false,
    defaultVisibility = undefined,
    requireSchool = false,
    requireEducation = false,
  } = options;

  if (!scope) {
    return { ok: false, status: 403, error: 'Forbidden: Missing tenant scope' };
  }

  if (requireEducation && scope.track !== 'education') {
    return { ok: false, status: 403, error: 'Forbidden: Endpoint requires an education workspace' };
  }

  const reqSchoolId = body?.schoolId;
  const reqDistrictId = body?.districtId;
  const reqOrgId = body?.orgId;
  const reqOrganizationId = body?.organizationId;
  const reqVisibility = body?.visibility;

  if (scope.track === 'corporate') {
    if (reqSchoolId || reqDistrictId) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Corporate workspaces cannot assign school or district IDs',
      };
    }
    if ((reqOrgId && reqOrgId !== scope.orgId) || (reqOrganizationId && reqOrganizationId !== scope.orgId)) {
      return { ok: false, status: 403, error: 'Forbidden: Organization outside your tenant scope' };
    }
    if (validateVisibility && reqVisibility !== undefined && !CORPORATE_VISIBILITIES.has(reqVisibility)) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Visibility level is not permitted in corporate workspaces',
      };
    }
    return {
      ok: true,
      orgId: scope.orgId,
      organizationId: scope.orgId,
      schoolId: undefined,
      districtId: undefined,
      visibility: reqVisibility || defaultVisibility || 'org',
    };
  }

  // Education track: derive allowed school/district exclusively from verified DB scope
  const allowedSchools =
    scope.role === 'district_admin' ? scope.childSchoolIds || [] : scope.schoolIds || [];

  let resolvedSchoolId;
  if (reqSchoolId) {
    if (!allowedSchools.includes(reqSchoolId)) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Target schoolId is outside your tenant scope',
      };
    }
    resolvedSchoolId = reqSchoolId;
  } else if (scope.role === 'district_admin') {
    resolvedSchoolId = requireSchool ? allowedSchools[0] || undefined : undefined;
  } else {
    resolvedSchoolId = allowedSchools[0] || (requireSchool ? scope.orgId : undefined);
  }

  if (reqDistrictId && reqDistrictId !== scope.districtId) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Target districtId is outside your tenant scope',
    };
  }
  const resolvedDistrictId = scope.districtId || undefined;

  const allowedOrgIds = new Set(
    [scope.orgId, scope.districtId, ...allowedSchools].filter(Boolean)
  );
  if (
    (reqOrgId && !allowedOrgIds.has(reqOrgId)) ||
    (reqOrganizationId && !allowedOrgIds.has(reqOrganizationId))
  ) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Target organization is outside your tenant scope',
    };
  }

  if (validateVisibility && reqVisibility !== undefined) {
    if (!EDUCATION_VISIBILITIES.has(reqVisibility)) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Invalid resource visibility for education workspaces',
      };
    }
    if (reqVisibility === 'school' && !resolvedSchoolId) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: School membership is required for school visibility',
      };
    }
    if (reqVisibility === 'district' && !resolvedDistrictId) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: District membership is required for district visibility',
      };
    }
    if (
      reqVisibility === 'verified' &&
      !['school_admin', 'district_admin', 'admin'].includes(scope.role)
    ) {
      return {
        ok: false,
        status: 403,
        error: 'Forbidden: Only institutional admins can publish verified resources',
      };
    }
  }

  const resolvedOrgId =
    scope.role === 'district_admin' && resolvedSchoolId ? resolvedSchoolId : scope.orgId;

  return {
    ok: true,
    orgId: resolvedOrgId,
    organizationId: resolvedOrgId,
    schoolId: resolvedSchoolId,
    districtId: resolvedDistrictId,
    visibility: reqVisibility || defaultVisibility || 'private',
  };
}

export { CORPORATE_ROLE_SET, EDUCATION_ROLE_SET };

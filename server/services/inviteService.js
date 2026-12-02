import crypto from 'crypto';
import { nanoid } from 'nanoid';
import { inviteRepo } from '../repositories/inviteRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { ALL_ROLES, CORPORATE_ROLES, EDUCATION_ROLES } from '../../shared/roles.ts';

const CORPORATE_ROLE_SET = new Set(CORPORATE_ROLES);
const EDUCATION_ROLE_SET = new Set(EDUCATION_ROLES);

export const hashInviteToken = (raw) =>
  crypto.createHash('sha256').update(String(raw || '')).digest('hex');

export class InviteServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates inviter track, role hierarchy, and tenant/school boundaries before issuing an invite.
 */
export async function createScopedInvite({ inviter, scope, body = {}, ip = 'unknown' }) {
  const {
    name = '',
    email,
    role: requestedRole,
    department = 'General',
    jobTitle = 'Team Member',
    schoolId: requestedSchoolId,
  } = body;

  if (!email || !String(email).includes('@')) {
    throw new InviteServiceError(400, 'A valid work or school email is required');
  }

  const role = requestedRole || (scope?.track === 'education' ? 'teacher' : 'learner');
  if (!ALL_ROLES.includes(role)) {
    throw new InviteServiceError(400, 'Invalid role specified');
  }

  // Enforce strict track isolation and prevent privilege escalation across tracks or tiers
  if (scope?.track === 'corporate') {
    if (!CORPORATE_ROLE_SET.has(role)) {
      throw new InviteServiceError(
        403,
        'Forbidden: Corporate workspaces can only invite corporate roles'
      );
    }
    if (requestedSchoolId) {
      throw new InviteServiceError(
        403,
        'Forbidden: Corporate admins cannot issue school-scoped invites'
      );
    }
  } else if (scope?.track === 'education') {
    if (!EDUCATION_ROLE_SET.has(role)) {
      throw new InviteServiceError(
        403,
        'Forbidden: Education admins cannot invite corporate or platform admin roles'
      );
    }
    if (inviter.role === 'school_admin' && ['admin', 'district_admin'].includes(role)) {
      throw new InviteServiceError(
        403,
        'Forbidden: School admins cannot invite district or platform admins'
      );
    }
    if (inviter.role === 'district_admin' && role === 'admin') {
      throw new InviteServiceError(
        403,
        'Forbidden: District admins cannot invite platform admins'
      );
    }
  } else {
    throw new InviteServiceError(403, 'Forbidden: Invalid inviter scope');
  }

  let targetSchoolId = null;
  let targetDistrictId = null;
  let targetOrgId = scope.orgId;
  let organizationName = inviter.organizationName || 'Quizbee Workspace';

  if (scope.track === 'corporate') {
    const orgDoc = await organizationRepo.findById(scope.orgId);
    organizationName = orgDoc?.name || inviter.organizationName || 'Acme Technologies Inc.';
  } else if (inviter.role === 'school_admin') {
    const allowedSchools = scope.schoolIds || [];
    if (requestedSchoolId) {
      if (!allowedSchools.includes(requestedSchoolId)) {
        throw new InviteServiceError(
          403,
          'Forbidden: Cannot issue invite for a school outside your administration'
        );
      }
      targetSchoolId = requestedSchoolId;
    } else {
      targetSchoolId = allowedSchools[0] || scope.orgId;
    }
    targetOrgId = targetSchoolId;
    const schoolDoc = await organizationRepo.findById(targetSchoolId);
    if (!schoolDoc) {
      throw new InviteServiceError(404, 'Target school organization not found');
    }
    if (schoolDoc.type === 'business') {
      throw new InviteServiceError(403, 'Forbidden: Cross-track target organization is not allowed');
    }
    organizationName = schoolDoc.name;
    targetDistrictId = schoolDoc.parentOrgId || scope.districtId || null;
  } else if (inviter.role === 'district_admin') {
    const districtId = scope.districtId || scope.orgId;
    const allowedChildSchools = scope.childSchoolIds || [];
    targetDistrictId = districtId;

    if (requestedSchoolId) {
      if (!allowedChildSchools.includes(requestedSchoolId)) {
        throw new InviteServiceError(
          403,
          'Forbidden: Target school is outside your district scope'
        );
      }
      targetSchoolId = requestedSchoolId;
      targetOrgId = requestedSchoolId;
      const schoolDoc = await organizationRepo.findById(requestedSchoolId);
      if (!schoolDoc || schoolDoc.type === 'business') {
        throw new InviteServiceError(403, 'Forbidden: Invalid target school in district');
      }
      organizationName = schoolDoc.name;
    } else {
      targetSchoolId = null;
      targetOrgId = districtId;
      const districtDoc = await organizationRepo.findById(districtId);
      organizationName = districtDoc?.name || inviter.organizationName || 'School District';
    }
  } else {
    throw new InviteServiceError(403, 'Forbidden: Role cannot issue tenant invitations');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    throw new InviteServiceError(409, 'A user with this email already exists');
  }

  const rawToken = `inv_${crypto.randomBytes(24).toString('hex')}`;
  const cleanName = String(name || normalizedEmail.split('@')[0].replace('.', ' ')).slice(0, 80);

  const invite = await inviteRepo.create({
    id: `inv_${nanoid(8)}`,
    tokenHash: hashInviteToken(rawToken),
    email: normalizedEmail,
    name: cleanName,
    role,
    orgId: targetOrgId,
    organizationName,
    schoolId: targetSchoolId,
    districtId: targetDistrictId,
    department,
    jobTitle,
    invitedById: inviter.id,
    status: 'pending',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await auditRepo.record({
    event: 'Invitation Issued',
    details: `${inviter.email} issued [${role}] invite for ${normalizedEmail} (${organizationName})`,
    actor: inviter.email,
    actorRole: inviter.role,
    status: 'success',
    ip,
  });

  const { tokenHash: _omit, ...safeInvite } = invite;
  return {
    success: true,
    invite: safeInvite,
    rawToken,
    inviteUrl: `/invite/${rawToken}`,
  };
}

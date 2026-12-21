import crypto from 'crypto';
import { nanoid } from 'nanoid';
import { inviteRepo } from '../repositories/inviteRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { ALL_ROLES } from '../../shared/roles.ts';
import { DEFAULT_ACTIVE_TEACHER_RIGHTS } from '../../shared/permissions.ts';

export const hashInviteToken = (raw) =>
  crypto.createHash('sha256').update(String(raw || '')).digest('hex');

export class InviteServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Validates inviter role and institution scope before issuing a signed invite token.
 */
export async function createScopedInvite({ inviter, scope, body = {}, ip = 'unknown' }) {
  const {
    name = '',
    email,
    role: requestedRole,
    department = 'General Studies',
    jobTitle,
    teacherRights,
  } = body;

  if (!email || !String(email).includes('@')) {
    throw new InviteServiceError(400, 'A valid institutional email is required');
  }

  const role = requestedRole || 'learner';
  if (!ALL_ROLES.includes(role)) {
    throw new InviteServiceError(400, `Invalid role specified. Must be one of: ${ALL_ROLES.join(', ')}`);
  }

  if (inviter.role !== 'admin') {
    throw new InviteServiceError(403, 'Forbidden: Only administrators can issue campus invitations');
  }

  const orgDoc = await organizationRepo.findById(scope.orgId);
  const organizationName = orgDoc?.name || inviter.organizationName || 'Oakridge College & High School';

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await userRepo.findByIdentifier(normalizedEmail);
  if (existing) {
    throw new InviteServiceError(409, 'A user with this email already exists');
  }

  const rawToken = `inv_${crypto.randomBytes(24).toString('hex')}`;
  const cleanName = String(name || normalizedEmail.split('@')[0].replace('.', ' ')).slice(0, 80);
  const resolvedJobTitle =
    jobTitle || (role === 'admin' ? 'Administrator' : role === 'teacher' ? 'Faculty' : 'Student');

  const invite = await inviteRepo.create({
    id: `inv_${nanoid(8)}`,
    tokenHash: hashInviteToken(rawToken),
    email: normalizedEmail,
    name: cleanName,
    role,
    teacherRights:
      role === 'teacher'
        ? { ...DEFAULT_ACTIVE_TEACHER_RIGHTS, ...(teacherRights || {}) }
        : undefined,
    orgId: scope.orgId,
    organizationName,
    department,
    jobTitle: resolvedJobTitle,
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

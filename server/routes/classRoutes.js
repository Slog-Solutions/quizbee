import express from 'express';
import { nanoid } from 'nanoid';
import crypto from 'crypto';
import { classRepo } from '../repositories/classRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { studentProfileRepo } from '../repositories/studentProfileRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { refreshTokenRepo } from '../repositories/refreshTokenRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import { authenticateToken, generateToken, verifyTokenValue } from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess, resolveTenantPlacement } from '../auth/rbac.js';
import { ROLE_PORTAL } from '../../shared/roles.ts';
import { ROLE_PERMISSIONS } from '../../shared/permissions.ts';

const router = express.Router();

const REFRESH_COOKIE_NAME = 'qb_refresh';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const generateClassJoinCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
};

// Public minimal class preview for /join/class/:classCode (NO student roster PII)
router.get('/code/:joinCode', async (req, res) => {
  const cls = await classRepo.findByJoinCode(req.params.joinCode);
  if (!cls) return res.status(404).json({ error: 'Class not found for this join code' });
  const school = cls.schoolId ? await organizationRepo.findById(cls.schoolId) : null;
  return res.json({
    id: cls.id,
    name: cls.name,
    subject: cls.subject,
    gradeLevel: cls.gradeLevel,
    ownerName: cls.ownerName,
    joinCode: cls.joinCode,
    schoolName: school?.name || 'Quizbee School',
  });
});

// POST /api/classes/join-by-code (Student minor-friendly username/password signup OR signed-in enroll)
router.post('/join-by-code', async (req, res) => {
  const { joinCode, username, name, password, email, gradeLevel, isMinor = true } = req.body;
  const cls = await classRepo.findByJoinCode(joinCode);
  if (!cls) return res.status(404).json({ error: 'Invalid class join code' });

  let userDoc = null;
  const authHeader = req.headers['authorization'];
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = verifyTokenValue(authHeader.split(' ')[1]);
      userDoc = await userRepo.findByIdSafe(decoded.id);
    } catch {}
  }

  if (userDoc) {
    if (userDoc.status === 'Suspended') {
      return res.status(403).json({ error: 'Forbidden: Account is suspended' });
    }
    if (userDoc.role !== 'student') {
      return res.status(403).json({
        error: 'Forbidden: Only student accounts can join a class roster via class code',
      });
    }
  }

  const resolvedClassOrgId = cls.schoolId || cls.orgId;
  if (!resolvedClassOrgId) {
    return res.status(400).json({ error: 'Class is missing an organization scope' });
  }

  if (!userDoc) {
    const cleanUsername = String(username || '').trim().toLowerCase();
    const cleanEmail = email ? String(email).trim().toLowerCase() : undefined;
    if ((!cleanUsername && !cleanEmail) || !password || String(password).length < 6) {
      return res.status(400).json({
        error: 'Username (or email) and password (min 6 chars) are required to join this class',
      });
    }

    if (cleanUsername) {
      const existingByUsername = await userRepo.findByUsername(cleanUsername);
      if (existingByUsername) {
        return res.status(409).json({ error: 'That username is already taken. Sign in or pick another.' });
      }
    }
    if (cleanEmail) {
      const existingByEmail = await userRepo.findByIdentifier(cleanEmail);
      if (existingByEmail) {
        return res.status(409).json({ error: 'That email already has an account. Please sign in.' });
      }
    }

    const school = cls.schoolId ? await organizationRepo.findById(cls.schoolId) : null;
    userDoc = await userRepo.create({
      id: `usr_stu_${nanoid(8)}`,
      username: cleanUsername || undefined,
      email: cleanEmail,
      name: String(name || cleanUsername || 'Student').slice(0, 80),
      password: String(password),
      role: 'student',
      orgId: resolvedClassOrgId,
      organizationId: resolvedClassOrgId,
      organizationName: school?.name || 'Quizbee School',
      schoolIds: cls.schoolId ? [cls.schoolId] : [resolvedClassOrgId],
      districtId: cls.districtId || school?.parentOrgId || undefined,
      gradeLevel: gradeLevel || cls.gradeLevel || '8',
      isMinor: Boolean(isMinor),
      authProvider: 'local',
      department: 'Student',
      jobTitle: 'Student',
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    });

    await studentProfileRepo.upsertForUser(userDoc.id, { avatar: '🐝', coins: 100, xp: 0 });
    await accommodationRepo.upsertForUser(userDoc.id, {});
  } else if (cls.schoolId && !(userDoc.schoolIds || []).includes(cls.schoolId)) {
    const nextSchoolIds = [...new Set([...(userDoc.schoolIds || []), cls.schoolId])];
    const updates = { schoolIds: nextSchoolIds };
    if (String(userDoc.orgId || '').startsWith('org_stu_ind_')) {
      const school = await organizationRepo.findById(cls.schoolId);
      updates.orgId = cls.schoolId;
      updates.organizationId = cls.schoolId;
      if (school?.name) updates.organizationName = school.name;
      if (cls.districtId || school?.parentOrgId) {
        updates.districtId = cls.districtId || school?.parentOrgId;
      }
    }
    userDoc = await userRepo.updateById(userDoc.id, updates);
  }

  const updatedClass = await classRepo.addStudentToRoster(cls.id, {
    userId: userDoc.id,
    name: userDoc.name,
    username: userDoc.username || undefined,
    email: userDoc.email || undefined,
    joinedAt: new Date().toISOString(),
  });

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');
  await refreshTokenRepo.create({
    tokenHash,
    userId: userDoc.id,
    familyId: `fam_${crypto.randomBytes(8).toString('hex')}`,
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  res.cookie(REFRESH_COOKIE_NAME, rawRefresh, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS,
  });

  await auditRepo.record({
    event: 'Student Joined Class',
    details: `${userDoc.name} joined class ${cls.name} (${cls.joinCode})`,
    actor: userDoc.email || userDoc.username || userDoc.id,
    actorRole: userDoc.role,
    status: 'success',
    ip: req.ip || 'unknown',
  });

  const token = generateToken(userDoc);
  return res.status(201).json({
    success: true,
    token,
    user: userDoc,
    permissions: ROLE_PERMISSIONS[userDoc.role] || [],
    rolePortal: ROLE_PORTAL[userDoc.role] || '/student',
    class: updatedClass,
  });
});

// GET /api/classes (RBAC: class.read + strict tenant/ownership scoping)
router.get('/', authenticateToken, requirePermission('class.read'), async (req, res) => {
  const filter = scopeFilter(req.scope, 'class');
  const classes = await classRepo.findAll(filter);
  return res.json(classes);
});

// GET /api/classes/:id (RBAC: class.read + single-doc canAccess -> 403 if outside scope)
router.get('/:id', authenticateToken, requirePermission('class.read'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: Class belongs to another teacher or school' });
  }
  return res.json(cls);
});

// POST /api/classes (RBAC: class.manage + validated tenant placement)
router.post('/', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const { name, subject = 'General', gradeLevel = '9', color = '#FF319F' } = req.body;
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Class name is required' });
  }

  const placement = resolveTenantPlacement(req.scope, req.body, {
    requireEducation: true,
    requireSchool: true,
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }
  if (!placement.schoolId) {
    return res.status(403).json({ error: 'Forbidden: A valid school scope is required to create a class' });
  }

  const created = await classRepo.create({
    id: `cls_${nanoid(8)}`,
    name: String(name).trim(),
    subject,
    gradeLevel,
    color,
    ownerId: req.user.id,
    ownerName: req.user.name,
    coTeacherIds: [],
    schoolId: placement.schoolId,
    districtId: placement.districtId,
    orgId: placement.schoolId,
    joinCode: generateClassJoinCode(),
    roster: [],
    source: 'manual',
    archived: false,
  });

  return res.status(201).json(created);
});

// PATCH /api/classes/:id (RBAC: class.manage + ownership/scope check)
router.patch('/:id', authenticateToken, requirePermission('class.manage'), async (req, res) => {
  const cls = await classRepo.findById(req.params.id);
  if (!cls) return res.status(404).json({ error: 'Class not found' });
  if (!canAccess(req.scope, cls, 'class')) {
    return res.status(403).json({ error: 'Forbidden: You cannot modify this class' });
  }

  const allowedUpdates = {};
  if (req.body.name !== undefined) allowedUpdates.name = String(req.body.name).trim();
  if (req.body.subject !== undefined) allowedUpdates.subject = req.body.subject;
  if (req.body.gradeLevel !== undefined) allowedUpdates.gradeLevel = req.body.gradeLevel;
  if (req.body.archived !== undefined) allowedUpdates.archived = Boolean(req.body.archived);
  if (Array.isArray(req.body.coTeacherIds)) allowedUpdates.coTeacherIds = req.body.coTeacherIds;
  if (req.body.regenerateJoinCode) allowedUpdates.joinCode = generateClassJoinCode();

  const updated = await classRepo.updateById(cls.id, allowedUpdates);
  return res.json(updated);
});

export default router;

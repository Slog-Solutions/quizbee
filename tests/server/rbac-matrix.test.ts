import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { ALL_ROLES } from '../../shared/roles.js';
import { PERMISSIONS, ROLE_PERMISSIONS, hasPermission } from '../../shared/permissions.js';
import { getUserPermissions, requirePermission } from '../../server/auth/rbac.js';
import { createApp } from '../../server/app.js';
import { User } from '../../server/models/User.js';
import { generateToken } from '../../server/middleware/auth.js';
import { startTestDb, stopTestDb, resetTestDb } from './helpers.js';

const app = createApp();

describe('Permission Matrix (3 roles x 27 permissions) & Server-Computed Teacher Authorization', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('evaluates every (role, permission) pair consistently across shared/permissions.ts and server RBAC', () => {
    expect(ALL_ROLES).toEqual(['admin', 'teacher', 'learner']);

    let pairsChecked = 0;
    for (const role of ALL_ROLES) {
      const expectedPerms = new Set(ROLE_PERMISSIONS[role]);
      const serverUser = { role, approvalStatus: 'active' };
      expect(getUserPermissions(serverUser)).toEqual(ROLE_PERMISSIONS[role]);

      for (const permission of PERMISSIONS) {
        pairsChecked++;
        const allowed = expectedPerms.has(permission);
        expect(hasPermission(role, permission)).toBe(allowed);

        const middleware = requirePermission(permission);
        const req: any = { user: serverUser };
        let statusCode = 200;
        let nextCalled = false;
        const res: any = {
          status(code: number) {
            statusCode = code;
            return this;
          },
          json() {
            return this;
          },
        };
        middleware(req, res, () => {
          nextCalled = true;
        });

        expect(nextCalled).toBe(allowed);
        if (!allowed) expect(statusCode).toBe(403);
      }
    }

    expect(pairsChecked).toBe(ALL_ROLES.length * PERMISSIONS.length);
  });

  it('computes permissions dynamically from MongoDB & enforces Admin-granted teacher rights', async () => {
    const learnerDoc = await User.findOne({ email: 'learner@quizbee.com' }).lean();
    expect(learnerDoc).toBeTruthy();

    // Mint a tampered JWT claiming role: 'admin' for a real 'learner' DB record
    const spoofedToken = generateToken({
      id: learnerDoc!.id,
      email: learnerDoc!.email,
      role: 'admin',
      orgId: learnerDoc!.orgId,
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${spoofedToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('learner');
    expect(meRes.body.permissions).not.toContain('org.admin');
    expect(meRes.body.permissions).not.toContain('content.create');

    const blockedAudit = await request(app)
      .get('/api/audit')
      .set('Authorization', `Bearer ${spoofedToken}`);
    expect(blockedAudit.status).toBe(403);

    // Pending/restricted teacher must be blocked (403) until Admin authorizes quiz rights
    const pendingTeacher = await User.findOne({ email: 'teacher2@quizbee.com' }).lean();
    expect(pendingTeacher?.approvalStatus).toBe('pending');
    const pendingToken = generateToken({
      id: pendingTeacher!.id,
      email: pendingTeacher!.email,
      role: 'teacher',
      orgId: pendingTeacher!.orgId,
    });

    const blockedCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({ title: 'Unauthorized Quiz', type: 'quiz', status: 'draft', questions: [] });
    expect(blockedCreate.status).toBe(403);

    // Admin grants approval + canCreateQuizzes to pendingTeacher
    const adminDoc = await User.findOne({ email: 'admin@quizbee.com' }).lean();
    const adminToken = generateToken({
      id: adminDoc!.id,
      email: adminDoc!.email,
      role: 'admin',
      orgId: adminDoc!.orgId,
    });

    const grantRes = await request(app)
      .patch(`/api/admin/users/${pendingTeacher!.id}/authorization`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        approvalStatus: 'active',
        teacherRights: {
          canCreateQuizzes: true,
          canEditQuizzes: true,
          canManageCourses: false,
          canManageClasses: true,
          canAssignWork: true,
          canHostLiveSessions: false,
          canUseAiStudio: false,
          canViewReports: true,
        },
      });
    expect(grantRes.status).toBe(200);
    expect(grantRes.body.user.approvalStatus).toBe('active');
    expect(grantRes.body.user.permissions).toContain('content.create');
    expect(grantRes.body.user.permissions).not.toContain('course.manage');

    const allowedCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({
        title: 'Authorized Biology Quiz',
        type: 'quiz',
        status: 'draft',
        questions: [],
      });
    expect(allowedCreate.status).toBe(201);

    const deniedCourse = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({ title: 'Denied Course', status: 'draft', modules: [] });
    expect(deniedCourse.status).toBe(403);
  });
});

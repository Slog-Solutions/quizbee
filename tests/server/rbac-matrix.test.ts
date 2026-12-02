import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { ALL_ROLES, ROLE_PORTAL } from '../../shared/roles';
import { PERMISSIONS, ROLE_PERMISSIONS, hasPermission } from '../../shared/permissions';
import { requirePermission } from '../../server/auth/rbac.js';
import { startTestDb, resetTestDb, stopTestDb, buildTestApp } from './helpers';

describe('Phase 2: Permission Matrix (8 roles x 27 permissions) & Server-Computed Auth', () => {
  const app = buildTestApp();

  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('evaluates every (role, permission) pair consistently between shared/permissions.ts and requirePermission middleware', () => {
    for (const role of ALL_ROLES) {
      expect(ROLE_PORTAL[role]).toBeTruthy();

      for (const perm of PERMISSIONS) {
        const expected = ROLE_PERMISSIONS[role].includes(perm);
        expect(hasPermission(role, perm)).toBe(expected);

        let nextCalled = false;
        let statusCode = 200;
        const req: any = {
          user: { id: `u_${role}`, email: `${role}@quizbee.com`, role },
          originalUrl: '/test',
          ip: '127.0.0.1',
        };
        const res: any = {
          status(code: number) {
            statusCode = code;
            return this;
          },
          json() {
            return this;
          },
        };

        requirePermission(perm)(req, res, () => {
          nextCalled = true;
        });

        expect(nextCalled).toBe(expected);
        if (!expected) expect(statusCode).toBe(403);
      }
    }
  });

  it('computes permissions authoritatively from MongoDB on every request rather than trusting JWT role/permission claims', async () => {
    // Sign a JWT claiming role='admin' and permissions=['org.admin'] for usr_learner_1 (who is 'learner' in DB)
    const secret = process.env.JWT_SECRET || 'quizbee_test_secret_key';
    const forgedAdminClaimJwt = jwt.sign(
      {
        id: 'usr_learner_1',
        email: 'learner@quizbee.com',
        role: 'admin',
        permissions: ['org.admin', 'content.create'],
      },
      secret,
      { expiresIn: '15m' }
    );

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forgedAdminClaimJwt}`);
    expect(meRes.status).toBe(200);
    // Server must compute 'learner' from DB, NOT 'admin' from JWT!
    expect(meRes.body.user.role).toBe('learner');
    expect(meRes.body.rolePortal).toBe('/learn');
    expect(meRes.body.permissions).not.toContain('org.admin');

    const auditBlocked = await request(app)
      .get('/api/audit')
      .set('Authorization', `Bearer ${forgedAdminClaimJwt}`);
    expect(auditBlocked.status).toBe(403);
  });
});

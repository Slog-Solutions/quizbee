import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server/app.js';
import { User } from '../../server/models/User.js';
import { bootstrapProductionAdmin, shouldAutoSeed } from '../../server/config/db.js';
import { startTestDb, stopTestDb, resetTestDb, loginAgent } from './helpers.js';

const app = createApp();

describe('Phase 1: Authentication, Mongoose 9 hooks & Refresh Token Rotation (3-Role Campus)', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('logs in all 3 seeded campus roles, rejects retired corporate/district logins, and blocks unauthenticated /me', async () => {
    const meAnon = await request(app).get('/api/auth/me');
    expect(meAnon.status).toBe(401);

    const accounts = [
      { id: 'admin@quizbee.com', pw: 'Admin@123', role: 'admin', portal: '/admin' },
      { id: 'teacher@quizbee.com', pw: 'Teacher@123', role: 'teacher', portal: '/teacher' },
      { id: 'learner@quizbee.com', pw: 'Learner@123', role: 'learner', portal: '/learn' },
    ];

    for (const acc of accounts) {
      const res = await request(app).post('/api/auth/login').send({
        email: acc.id,
        password: acc.pw,
      });
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe(acc.role);
      expect(res.body.rolePortal).toBe(acc.portal);
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(typeof res.body.token).toBe('string');

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${res.body.token}`);
      expect(me.status).toBe(200);
      expect(me.body.authenticated).toBe(true);
      expect(me.body.user.role).toBe(acc.role);
    }

    for (const retiredEmail of [
      'trainer@quizbee.com',
      'manager@quizbee.com',
      'schooladmin@quizbee.com',
      'districtadmin@quizbee.com',
      'student@quizbee.com',
    ]) {
      const res = await request(app).post('/api/auth/login').send({
        email: retiredEmail,
        password: 'Password123',
      });
      expect(res.status).toBe(401);
    }
  });

  it('hashes passwords on /register, allows learner immediately, sets teacher pending approval, and blocks admin self-signup', async () => {
    const adminSignup = await request(app).post('/api/auth/register').send({
      name: 'Rogue Admin',
      email: 'rogueadmin@campus.edu',
      password: 'Password!99',
      role: 'admin',
    });
    expect(adminSignup.status).toBe(403);

    const learnerSignup = await request(app).post('/api/auth/register').send({
      name: 'New Campus Student',
      email: 'newlearner@campus.edu',
      password: 'StrongPassword!99',
      role: 'learner',
    });
    expect(learnerSignup.status).toBe(201);
    expect(learnerSignup.body.user.role).toBe('learner');
    expect(learnerSignup.body.rolePortal).toBe('/learn');
    expect(learnerSignup.body.user.approvalStatus).toBe('active');

    const storedLearner = await User.findOne({ email: 'newlearner@campus.edu' }).lean();
    expect(storedLearner?.passwordHash).toBeDefined();
    expect(storedLearner?.passwordHash).not.toBe('StrongPassword!99');
    expect(storedLearner?.passwordHash.startsWith('$2')).toBe(true);

    const teacherSignup = await request(app).post('/api/auth/register').send({
      name: 'Pending Lecturer',
      email: 'pendingteacher@campus.edu',
      password: 'StrongPassword!99',
      role: 'teacher',
      department: 'Physics',
    });
    expect(teacherSignup.status).toBe(201);
    expect(teacherSignup.body.user.role).toBe('teacher');
    expect(teacherSignup.body.user.approvalStatus).toBe('pending');
    expect(teacherSignup.body.permissions).not.toContain('content.create');

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'newlearner@campus.edu',
      password: 'StrongPassword!99',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.email).toBe('newlearner@campus.edu');
  });

  it('rotates refresh tokens and revokes the entire token family if an old cookie is reused', async () => {
    const { res } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const cookies1 = (res.headers['set-cookie'] as string[]) || [];
    expect(cookies1.some((c: string) => c.startsWith('qb_refresh='))).toBe(true);

    const r1 = await request(app).post('/api/auth/refresh').set('Cookie', cookies1);
    expect(r1.status).toBe(200);
    expect(typeof r1.body.token).toBe('string');
    const cookies2 = (r1.headers['set-cookie'] as string[]) || [];
    expect(cookies2.length).toBeGreaterThan(0);

    // Reusing stale cookies1 triggers family revocation
    const reuse = await request(app).post('/api/auth/refresh').set('Cookie', cookies1);
    expect(reuse.status).toBe(401);

    // Legitimate latest cookie is now ALSO revoked because family was poisoned
    const afterPoison = await request(app).post('/api/auth/refresh').set('Cookie', cookies2);
    expect(afterPoison.status).toBe(401);
  });

  it('revokes refresh family on /logout', async () => {
    const { res } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const cookies = (res.headers['set-cookie'] as string[]) || [];
    const out = await request(app).post('/api/auth/logout').set('Cookie', cookies);
    expect(out.status).toBe(200);

    const refreshAfterLogout = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(refreshAfterLogout.status).toBe(401);
  });

  it('disables automatic demo seeding in production unless explicitly enabled', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevAllow = process.env.ALLOW_DEMO_SEED;
    const prevDisable = process.env.DISABLE_AUTO_SEED;
    try {
      delete process.env.ALLOW_DEMO_SEED;
      delete process.env.DISABLE_AUTO_SEED;
      process.env.NODE_ENV = 'production';
      expect(shouldAutoSeed()).toBe(false);

      process.env.NODE_ENV = 'development';
      expect(shouldAutoSeed()).toBe(true);

      process.env.DISABLE_AUTO_SEED = 'true';
      expect(shouldAutoSeed()).toBe(false);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevAllow === undefined) delete process.env.ALLOW_DEMO_SEED;
      else process.env.ALLOW_DEMO_SEED = prevAllow;
      if (prevDisable === undefined) delete process.env.DISABLE_AUTO_SEED;
      else process.env.DISABLE_AUTO_SEED = prevDisable;
    }
  });

  it('bootstraps an initial admin from environment variables when no admins exist and stays idempotent', async () => {
    await User.deleteMany({});
    const prevEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
    const prevPw = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'dean@campus.edu';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'StrongBootPassword!99';

    try {
      const created = await bootstrapProductionAdmin();
      expect(created).toBeTruthy();
      expect(created?.role).toBe('admin');

      const duplicate = await bootstrapProductionAdmin();
      expect(duplicate).toBeNull();

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'dean@campus.edu',
        password: 'StrongBootPassword!99',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe('admin');
    } finally {
      if (prevEmail === undefined) delete process.env.BOOTSTRAP_ADMIN_EMAIL;
      else process.env.BOOTSTRAP_ADMIN_EMAIL = prevEmail;
      if (prevPw === undefined) delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
      else process.env.BOOTSTRAP_ADMIN_PASSWORD = prevPw;
    }
  });
});

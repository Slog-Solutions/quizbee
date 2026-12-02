import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDb, resetTestDb, stopTestDb, buildTestApp, loginAgent } from './helpers';
import { User } from '../../server/models/User.js';
import { shouldAutoSeed, bootstrapProductionAdmin } from '../../server/config/db.js';

describe('Phase 1: Authentication, Mongoose 9 hooks & Refresh Token Rotation', () => {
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

  it('logs in all 4 seeded corporate roles and rejects unauthenticated /me', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const accounts = [
      { id: 'admin@quizbee.com', pw: 'Admin@123', role: 'admin', portal: '/admin' },
      { id: 'trainer@quizbee.com', pw: 'Trainer@123', role: 'trainer', portal: '/trainer' },
      { id: 'manager@quizbee.com', pw: 'Manager@123', role: 'manager', portal: '/manager' },
      { id: 'learner@quizbee.com', pw: 'Learner@123', role: 'learner', portal: '/learn' },
    ];

    for (const acc of accounts) {
      const { res, token } = await loginAgent(app, acc.id, acc.pw);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.rolePortal).toBe(acc.portal);
      expect(res.body.user.role).toBe(acc.role);
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.headers['set-cookie']?.some((c: string) => c.startsWith('qb_refresh='))).toBe(true);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.authenticated).toBe(true);
      expect(meRes.body.user.email).toBe(acc.id);
      expect(Array.isArray(meRes.body.permissions)).toBe(true);
    }
  });

  it('hashes passwords via Mongoose 9 pre-save hook on /register and allows immediate sign-in', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Taylor QA',
      email: 'taylor.qa@quizbee.com',
      password: 'Password@999',
      organizationName: 'Acme Technologies Inc.',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);
    expect(reg.body.user.role).toBe('learner');

    const dbUser = await User.findOne({ email: 'taylor.qa@quizbee.com' }).lean();
    expect(dbUser).toBeTruthy();
    expect((dbUser as any).password).toBeUndefined();
    expect((dbUser as any).passwordHash).toMatch(/^\$2[aby]\$/);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'taylor.qa@quizbee.com',
      password: 'Password@999',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
  });

  it('rotates refresh tokens and revokes the entire token family if an old cookie is reused', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'trainer@quizbee.com',
      password: 'Trainer@123',
    });
    expect(loginRes.status).toBe(200);

    const cookie1 = loginRes.headers['set-cookie'].find((c: string) => c.startsWith('qb_refresh='));
    expect(cookie1).toBeTruthy();

    // First legitimate refresh rotates cookie1 -> cookie2
    const ref1 = await request(app).post('/api/auth/refresh').set('Cookie', cookie1!);
    expect(ref1.status).toBe(200);
    expect(ref1.body.token).toBeTruthy();

    const cookie2 = ref1.headers['set-cookie'].find((c: string) => c.startsWith('qb_refresh='));
    expect(cookie2).toBeTruthy();
    expect(cookie2).not.toBe(cookie1);

    // Attacker replays stolen old cookie1 -> must reject 401 and revoke entire family
    const replayRes = await request(app).post('/api/auth/refresh').set('Cookie', cookie1!);
    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error).toMatch(/Reuse/i);

    // Even newer cookie2 is now revoked cleanly
    const afterRevoke = await request(app).post('/api/auth/refresh').set('Cookie', cookie2!);
    expect(afterRevoke.status).toBe(401);
  });

  it('revokes refresh family on /logout', async () => {
    const { agent } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');
    const refBefore = await agent.post('/api/auth/refresh');
    expect(refBefore.status).toBe(200);

    const out = await agent.post('/api/auth/logout');
    expect(out.status).toBe(200);

    const refAfter = await agent.post('/api/auth/refresh');
    expect(refAfter.status).toBe(401);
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
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'founder@enterprise.io';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'StrongBootPassword!99';

    try {
      const created = await bootstrapProductionAdmin();
      expect(created).toBeTruthy();
      expect(created?.role).toBe('admin');

      // Second call must be a no-op since admin already exists
      const duplicate = await bootstrapProductionAdmin();
      expect(duplicate).toBeNull();

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'founder@enterprise.io',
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

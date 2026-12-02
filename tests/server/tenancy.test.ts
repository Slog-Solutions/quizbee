import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { startTestDb, resetTestDb, stopTestDb, buildTestApp, loginAgent } from './helpers';
import { User } from '../../server/models/User.js';

describe('Phase 2: Multi-Tenancy Scoping, 8 Demo Portals, Invites & Education Signup', () => {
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

  it('authenticates all 8 seeded corporate and education accounts and returns each exact ROLE_PORTAL', async () => {
    const accounts = [
      { id: 'admin@quizbee.com', pw: 'Admin@123', role: 'admin', portal: '/admin' },
      { id: 'trainer@quizbee.com', pw: 'Trainer@123', role: 'trainer', portal: '/trainer' },
      { id: 'manager@quizbee.com', pw: 'Manager@123', role: 'manager', portal: '/manager' },
      { id: 'learner@quizbee.com', pw: 'Learner@123', role: 'learner', portal: '/learn' },
      { id: 'teacher@quizbee.com', pw: 'Teacher@123', role: 'teacher', portal: '/teacher' },
      { id: 'student@quizbee.com', pw: 'Student@123', role: 'student', portal: '/student' },
      { id: 'schooladmin@quizbee.com', pw: 'SchoolAdmin@123', role: 'school_admin', portal: '/school-admin' },
      { id: 'districtadmin@quizbee.com', pw: 'DistrictAdmin@123', role: 'district_admin', portal: '/district-admin' },
    ];

    for (const acc of accounts) {
      const { res } = await loginAgent(app, acc.id, acc.pw);
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe(acc.role);
      expect(res.body.rolePortal).toBe(acc.portal);
    }
  });

  it('enforces strict class, school, district, corporate, and student tenancy isolation', async () => {
    const { token: teacher1 } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: teacher2 } = await loginAgent(app, 'teacher2@quizbee.com', 'Teacher@123');
    const { token: schoolAdmin } = await loginAgent(app, 'schooladmin@quizbee.com', 'SchoolAdmin@123');
    const { token: districtAdmin } = await loginAgent(app, 'districtadmin@quizbee.com', 'DistrictAdmin@123');
    const { token: corpTrainer } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const { token: student } = await loginAgent(app, 'student@quizbee.com', 'Student@123');

    // 1. Teacher A sees only own classes; reading Teacher B's class returns 403
    const t1Classes = await request(app).get('/api/classes').set('Authorization', `Bearer ${teacher1}`);
    expect(t1Classes.status).toBe(200);
    expect(t1Classes.body.map((c: any) => c.id)).toEqual(['cls_oakridge_bio']);

    const t1ReadsT2 = await request(app)
      .get('/api/classes/cls_maple_sci')
      .set('Authorization', `Bearer ${teacher1}`);
    expect(t1ReadsT2.status).toBe(403);

    // Teacher A granted co-teacher access on cls_maple_sci -> allowed
    await request(app)
      .patch('/api/classes/cls_maple_sci')
      .set('Authorization', `Bearer ${teacher2}`)
      .send({ coTeacherIds: ['usr_teacher_1'] });
    const t1CoTaught = await request(app)
      .get('/api/classes/cls_maple_sci')
      .set('Authorization', `Bearer ${teacher1}`);
    expect(t1CoTaught.status).toBe(200);

    // 2. School Admin is scoped strictly to Oakridge High School (cannot access Maple Creek Middle)
    const saClasses = await request(app).get('/api/classes').set('Authorization', `Bearer ${schoolAdmin}`);
    expect(saClasses.status).toBe(200);
    expect(saClasses.body.map((c: any) => c.id)).toEqual(['cls_oakridge_bio']);

    const saOtherOrg = await request(app)
      .get('/api/orgs/org_maple_middle')
      .set('Authorization', `Bearer ${schoolAdmin}`);
    expect(saOtherOrg.status).toBe(403);

    const saOtherClass = await request(app)
      .get('/api/classes/cls_maple_sci')
      .set('Authorization', `Bearer ${schoolAdmin}`);
    expect(saOtherClass.status).toBe(403);

    // 3. District Admin sees district + ALL child schools, never Acme Corporate
    const daOrgs = await request(app).get('/api/orgs').set('Authorization', `Bearer ${districtAdmin}`);
    expect(daOrgs.status).toBe(200);
    const orgIds = daOrgs.body.map((o: any) => o.id);
    expect(orgIds).toContain('org_oakridge_district');
    expect(orgIds).toContain('org_oakridge_high');
    expect(orgIds).toContain('org_maple_middle');
    expect(orgIds).not.toContain('org_acme');

    const daClasses = await request(app).get('/api/classes').set('Authorization', `Bearer ${districtAdmin}`);
    expect(daClasses.status).toBe(200);
    expect(daClasses.body.map((c: any) => c.id).sort()).toEqual(['cls_maple_sci', 'cls_oakridge_bio']);

    // 4. Corporate Trainer cannot access education classes (403)
    const corpToClasses = await request(app).get('/api/classes').set('Authorization', `Bearer ${corpTrainer}`);
    expect(corpToClasses.status).toBe(403);

    // 5. Student cannot call teacher/admin APIs (403), but CAN access /api/student/dashboard & /api/student/classes
    for (const [method, url] of [
      ['get', '/api/classes'],
      ['post', '/api/classes'],
      ['post', '/api/resources'],
      ['post', '/api/sessions'],
      ['post', '/api/ai/generate'],
      ['get', '/api/reports'],
      ['get', '/api/auth/users'],
    ] as const) {
      const r = await (request(app) as any)[method](url).set('Authorization', `Bearer ${student}`).send({});
      expect(r.status).toBe(403);
    }

    const stuDash = await request(app)
      .get('/api/student/dashboard')
      .set('Authorization', `Bearer ${student}`);
    expect(stuDash.status).toBe(200);
    expect(stuDash.body.classes.map((c: any) => c.id)).toContain('cls_oakridge_bio');
  });

  it('supports teacher self-serve signup, minor student class-code join without email, demo requests, and secure invite tokens', async () => {
    // 1. Public school search
    const schoolsRes = await request(app).get('/api/orgs/schools?q=Oakridge');
    expect(schoolsRes.status).toBe(200);
    expect(schoolsRes.body.some((s: any) => s.id === 'org_oakridge_high')).toBe(true);

    // 2. Teacher self-signup ("My school isn't listed" -> creates new school Organization)
    const tSignup = await request(app).post('/api/auth/register').send({
      name: 'Clara Dawson',
      email: 'clara@westlake.edu',
      password: 'Password@123',
      role: 'teacher',
      schoolName: 'Westlake Charter Academy',
    });
    expect(tSignup.status).toBe(201);
    expect(tSignup.body.user.role).toBe('teacher');
    expect(tSignup.body.rolePortal).toBe('/teacher');
    expect(tSignup.body.user.organizationName).toBe('Westlake Charter Academy');

    // Privilege escalation blocked on /register
    for (const forbiddenRole of ['admin', 'school_admin', 'district_admin', 'manager', 'trainer']) {
      const blocked = await request(app).post('/api/auth/register').send({
        name: 'Attacker',
        email: `evil_${forbiddenRole}@test.com`,
        password: 'Password@123',
        role: forbiddenRole,
      });
      expect(blocked.status).toBe(403);
    }

    // 3. Minor student joins BIO101 using username + password ONLY (no email)
    const minorJoin = await request(app).post('/api/classes/join-by-code').send({
      joinCode: 'BIO101',
      name: 'Leo Young',
      username: 'leo_bio_10',
      password: 'Password99',
      isMinor: true,
    });
    expect(minorJoin.status).toBe(201);
    expect(minorJoin.body.user.role).toBe('student');
    expect(minorJoin.body.user.username).toBe('leo_bio_10');
    expect(minorJoin.body.user.isMinor).toBe(true);
    expect(minorJoin.body.class.roster.some((r: any) => r.username === 'leo_bio_10')).toBe(true);

    const minorLogin = await request(app).post('/api/auth/login').send({
      loginId: 'leo_bio_10',
      password: 'Password99',
    });
    expect(minorLogin.status).toBe(200);
    expect(minorLogin.body.rolePortal).toBe('/student');

    // 4. Institutional DemoRequest submission
    const demoRes = await request(app).post('/api/demo-requests').send({
      name: 'Dr. Henry Morgan',
      email: 'hmorgan@pinehills.edu',
      organizationName: 'Pine Hills USD',
      organizationType: 'district',
    });
    expect(demoRes.status).toBe(201);
    expect(demoRes.body.success).toBe(true);

    // 5. Secure Invite flow (no Welcome@123 account created beforehand!)
    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const issueInvite = await request(app)
      .post('/api/auth/invite')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Nina Invited',
        email: 'nina.invited@acme.com',
        role: 'manager',
        department: 'Engineering',
      });
    expect(issueInvite.status).toBe(201);
    const rawToken = issueInvite.body.rawToken;
    expect(rawToken).toBeTruthy();

    // User does NOT exist yet before accepting (no Welcome@123 backdoor!)
    const preAcceptUser = await User.findOne({ email: 'nina.invited@acme.com' }).lean();
    expect(preAcceptUser).toBeNull();

    const validateRes = await request(app).get(`/api/invites/${rawToken}`);
    expect(validateRes.status).toBe(200);
    expect(validateRes.body.role).toBe('manager');

    const acceptRes = await request(app).post(`/api/invites/${rawToken}/accept`).send({
      name: 'Nina Verified',
      password: 'MyOwnPassword@2026',
    });
    expect(acceptRes.status).toBe(201);
    expect(acceptRes.body.user.role).toBe('manager');
    expect(acceptRes.body.rolePortal).toBe('/manager');

    // Token cannot be reused twice
    const replayAccept = await request(app).post(`/api/invites/${rawToken}/accept`).send({
      password: 'AnotherPassword@2026',
    });
    expect(replayAccept.status).toBe(410);
  });
});

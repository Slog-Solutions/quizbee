import http from 'http';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { Server as SocketIOServer } from 'socket.io';
import { io as ioClient } from 'socket.io-client';
import {
  startTestDb,
  resetTestDb,
  stopTestDb,
  buildTestApp,
  loginAgent,
  containsKeyDeep,
} from './helpers';
import { initSessionSocket } from '../../server/sockets/sessionSocket.js';
import { User } from '../../server/models/User.js';
import { Class } from '../../server/models/Class.js';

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

  it('blocks cross-tenant and peer teachers from session answer keys, socket host control, and reports', async () => {
    const { token: schoolAdminToken } = await loginAgent(app, 'schooladmin@quizbee.com', 'SchoolAdmin@123');
    const { token: teacherAToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: teacherBToken } = await loginAgent(app, 'teacher2@quizbee.com', 'Teacher@123');
    const { token: corpTrainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');

    // Create a same-school peer teacher inside Oakridge High
    const peerInv = await request(app)
      .post('/api/invites')
      .set('Authorization', `Bearer ${schoolAdminToken}`)
      .send({
        name: 'Oakridge Peer Teacher',
        email: 'peer.oak@oakridge.edu',
        role: 'teacher',
        schoolId: 'org_oakridge_high',
      });
    expect(peerInv.status).toBe(201);
    const peerAccept = await request(app)
      .post(`/api/invites/${peerInv.body.rawToken}/accept`)
      .send({ password: 'PeerPassword@123' });
    expect(peerAccept.status).toBe(201);
    const peerTeacherToken = peerAccept.body.token;

    // Teacher A creates a live session
    const sessRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ resourceId: 'res_edu_bio_1', mode: 'live_instructor' });
    expect(sessRes.status).toBe(201);
    const joinCode = sessRes.body.joinCode;

    // 1. GET /api/sessions/:code exposes answer key ONLY to Teacher A
    const hostView = await request(app)
      .get(`/api/sessions/${joinCode}`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(hostView.status).toBe(200);
    expect(hostView.body.resource.questions[0].options.some((o: any) => o.isCorrect === true)).toBe(true);

    for (const outsiderToken of [peerTeacherToken, teacherBToken, corpTrainerToken]) {
      const res = await request(app)
        .get(`/api/sessions/${joinCode}`)
        .set('Authorization', `Bearer ${outsiderToken}`);
      expect(res.status).toBe(200);
      expect(containsKeyDeep(res.body, ['isCorrect', 'answerKey'])).toBeNull();
    }

    // 2. Socket.IO host hijack blocked for peer teacher, cross-school teacher, and corporate trainer;
    //    AND demoting/suspending host in DB revokes active socket privileges immediately.
    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, { cors: { origin: '*' } });
    initSessionSocket(io);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;

    const connectClient = (token: string) =>
      ioClient(`http://127.0.0.1:${port}`, { auth: { token }, transports: ['websocket'] });

    const teacherASock = connectClient(teacherAToken);
    const peerSock = connectClient(peerTeacherToken);
    const teacherBSock = connectClient(teacherBToken);
    const trainerSock = connectClient(corpTrainerToken);

    const expectSocketError = (sock: any, eventName: string, payload: any) =>
      new Promise<any>((resolve, reject) => {
        let settled = false;
        const onHostState = () => {
          settled = true;
          sock.off('session:error', onErr);
          reject(new Error('Unauthorized socket unexpectedly received host:state'));
        };
        const onErr = (err: any) => {
          settled = true;
          sock.off('host:state', onHostState);
          resolve(err);
        };
        sock.once('host:state', onHostState);
        sock.once('session:error', onErr);
        sock.emit(eventName, payload);
        setTimeout(() => {
          if (!settled) {
            sock.off('host:state', onHostState);
            sock.off('session:error', onErr);
            reject(new Error(`Timed out waiting for session:error on ${eventName}`));
          }
        }, 3000);
      });

    try {
      for (const sock of [peerSock, teacherBSock, trainerSock]) {
        const joinErr = await expectSocketError(sock, 'join-session', { sessionCode: joinCode, role: 'host' });
        expect(joinErr.error).toMatch(/403|Forbidden/i);
        const startErr = await expectSocketError(sock, 'start-session', { sessionCode: joinCode });
        expect(startErr.error).toMatch(/403|Forbidden/i);
      }

      // Verify session status is still waiting
      const stillWaiting = await request(app).get(`/api/sessions/${joinCode}`);
      expect(stillWaiting.body.status).toBe('waiting');

      // Teacher A joins cleanly as host
      const hostState = await new Promise<any>((resolve, reject) => {
        teacherASock.once('host:state', resolve);
        teacherASock.once('session:error', (e: any) => reject(new Error(e.error)));
        teacherASock.emit('join-session', { sessionCode: joinCode, role: 'host' });
      });
      expect(hostState.joinCode).toBe(joinCode);
      expect(hostState.resource.questions[0].options.some((o: any) => o.isCorrect === true)).toBe(true);

      // Demote Teacher A in MongoDB while socket remains connected -> next host event rejected
      await User.updateOne({ id: 'usr_teacher_1' }, { $set: { role: 'student' } });
      const demotedErr = await expectSocketError(teacherASock, 'start-session', { sessionCode: joinCode });
      expect(demotedErr.error).toMatch(/403|Forbidden/i);

      await User.updateOne({ id: 'usr_teacher_1' }, { $set: { role: 'teacher' } });
    } finally {
      teacherASock.disconnect();
      peerSock.disconnect();
      teacherBSock.disconnect();
      trainerSock.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
    }

    // 3. End session -> Teacher A and School Admin read report; peer teacher & Teacher B are blocked (403)
    const endRes = await request(app)
      .post(`/api/sessions/${joinCode}/end`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(endRes.status).toBe(200);
    const reportId = endRes.body.report.id;

    expect(
      (await request(app).get(`/api/reports/${reportId}`).set('Authorization', `Bearer ${teacherAToken}`)).status
    ).toBe(200);
    expect(
      (await request(app).get(`/api/reports/${reportId}`).set('Authorization', `Bearer ${schoolAdminToken}`)).status
    ).toBe(200);
    expect(
      (await request(app).get(`/api/reports/${reportId}`).set('Authorization', `Bearer ${peerTeacherToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/reports/${reportId}`).set('Authorization', `Bearer ${teacherBToken}`)).status
    ).toBe(403);
  });

  it('enforces cross-tenant/track bounds on invites and rejects concurrent invite replay atomically', async () => {
    const { token: schoolAdminToken } = await loginAgent(app, 'schooladmin@quizbee.com', 'SchoolAdmin@123');
    const { token: districtAdminToken } = await loginAgent(app, 'districtadmin@quizbee.com', 'DistrictAdmin@123');
    const { token: corpAdminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');

    // School admin cannot cross into Maple Middle or Corporate Acme, nor invite admin/district_admin/manager
    for (const [endpoint, body] of [
      ['/api/invites', { email: 'x1@maple.edu', role: 'teacher', schoolId: 'org_maple_middle' }],
      ['/api/auth/invite', { email: 'x2@maple.edu', role: 'teacher', schoolId: 'org_maple_middle' }],
      ['/api/invites', { email: 'x3@acme.com', role: 'teacher', schoolId: 'org_acme' }],
      ['/api/invites', { email: 'x4@oak.edu', role: 'admin' }],
      ['/api/invites', { email: 'x5@oak.edu', role: 'district_admin' }],
      ['/api/invites', { email: 'x6@oak.edu', role: 'manager' }],
    ] as const) {
      const r = await request(app)
        .post(endpoint)
        .set('Authorization', `Bearer ${schoolAdminToken}`)
        .send(body);
      expect(r.status).toBe(403);
    }

    // District admin cannot invite corporate/platform admin or pass org_acme
    for (const body of [
      { email: 'd1@oakusd.edu', role: 'admin' },
      { email: 'd2@oakusd.edu', role: 'trainer' },
      { email: 'd3@acme.com', role: 'teacher', schoolId: 'org_acme' },
    ]) {
      const r = await request(app)
        .post('/api/invites')
        .set('Authorization', `Bearer ${districtAdminToken}`)
        .send(body);
      expect(r.status).toBe(403);
    }

    // District admin CAN invite into a child school within their district
    const validDistInv = await request(app)
      .post('/api/invites')
      .set('Authorization', `Bearer ${districtAdminToken}`)
      .send({
        name: 'Maple New Teacher',
        email: 'maple.new@oakridgeusd.edu',
        role: 'teacher',
        schoolId: 'org_maple_middle',
      });
    expect(validDistInv.status).toBe(201);
    expect(validDistInv.body.invite.schoolId).toBe('org_maple_middle');
    expect(validDistInv.body.invite.districtId).toBe('org_oakridge_district');
    expect(validDistInv.body.invite.organizationName).toBe('Maple Creek Middle School');

    // Corporate admin cannot invite education roles or attach schoolId
    expect(
      (
        await request(app)
          .post('/api/invites')
          .set('Authorization', `Bearer ${corpAdminToken}`)
          .send({ email: 'c1@acme.com', role: 'teacher' })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/invites')
          .set('Authorization', `Bearer ${corpAdminToken}`)
          .send({ email: 'c2@acme.com', role: 'learner', schoolId: 'org_oakridge_high' })
      ).status
    ).toBe(403);

    // Concurrent acceptance of one invite must produce exactly one 201 and one 410 (never 500)
    const token = validDistInv.body.rawToken;
    const [r1, r2] = await Promise.all([
      request(app).post(`/api/invites/${token}/accept`).send({ password: 'Password@123' }),
      request(app).post(`/api/invites/${token}/accept`).send({ password: 'Password@123' }),
    ]);
    expect([r1.status, r2.status].sort((a, b) => a - b)).toEqual([201, 410]);
  });

  it('isolates self-registered teachers/students from Oakridge High and rejects non-student join-by-code callers', async () => {
    // 1. Self-registered teacher spoofing schoolId='org_oakridge_high' gets isolated org & zero school access
    const rogueTeacher = await request(app).post('/api/auth/register').send({
      name: 'Rogue Teacher',
      email: 'rogue.teacher@external.edu',
      password: 'Password@123',
      role: 'teacher',
      schoolId: 'org_oakridge_high',
    });
    expect(rogueTeacher.status).toBe(201);
    expect(rogueTeacher.body.user.orgId).toMatch(/^org_sch_ind_/);
    expect(rogueTeacher.body.user.schoolIds).not.toContain('org_oakridge_high');
    expect(rogueTeacher.body.user.districtId).toBeFalsy();

    const rogueToken = rogueTeacher.body.token;
    const readSchoolRes = await request(app)
      .get('/api/resources/res_edu_bio_1')
      .set('Authorization', `Bearer ${rogueToken}`);
    expect(readSchoolRes.status).toBe(403);

    const rogueClasses = await request(app)
      .get('/api/classes')
      .set('Authorization', `Bearer ${rogueToken}`);
    expect(rogueClasses.status).toBe(200);
    expect(rogueClasses.body).toEqual([]);

    // 2. Self-registered student cannot attach to Oakridge High by default or via schoolId
    const selfStudent = await request(app).post('/api/auth/register').send({
      name: 'Self Student',
      email: 'self.student@external.edu',
      password: 'Password@123',
      role: 'student',
      schoolId: 'org_oakridge_high',
    });
    expect(selfStudent.status).toBe(201);
    expect(selfStudent.body.user.orgId).toMatch(/^org_stu_ind_/);
    expect(selfStudent.body.user.schoolIds).toEqual([]);

    const stuReadSchoolRes = await request(app)
      .get('/api/resources/res_edu_bio_1')
      .set('Authorization', `Bearer ${selfStudent.body.token}`);
    expect(stuReadSchoolRes.status).toBe(403);

    // 3. Authenticated non-student accounts cannot abuse POST /api/classes/join-by-code
    const { token: teacherAToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const rosterBefore = (await Class.findOne({ id: 'cls_oakridge_bio' }).lean())?.roster?.length || 0;

    for (const nonStudentToken of [teacherAToken, adminToken]) {
      const joinBlocked = await request(app)
        .post('/api/classes/join-by-code')
        .set('Authorization', `Bearer ${nonStudentToken}`)
        .send({ joinCode: 'BIO101' });
      expect(joinBlocked.status).toBe(403);
    }

    const rosterAfter = (await Class.findOne({ id: 'cls_oakridge_bio' }).lean())?.roster?.length || 0;
    expect(rosterAfter).toBe(rosterBefore);

    // 4. Legitimate signed-in unattached student CAN join BIO101 by code
    const legitimateJoin = await request(app)
      .post('/api/classes/join-by-code')
      .set('Authorization', `Bearer ${selfStudent.body.token}`)
      .send({ joinCode: 'BIO101' });
    expect(legitimateJoin.status).toBe(201);
    expect(legitimateJoin.body.user.schoolIds).toContain('org_oakridge_high');
  });

  it('rejects client-supplied schoolId, districtId, and visibility spoofing on classes, resources, and courses', async () => {
    const { token: teacherAToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: districtAdminToken } = await loginAgent(app, 'districtadmin@quizbee.com', 'DistrictAdmin@123');
    const { token: corpTrainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');

    const indepReg = await request(app).post('/api/auth/register').send({
      name: 'Indie Educator',
      email: 'indie.sec@external.edu',
      password: 'Password@123',
      role: 'teacher',
      schoolName: 'Indie Academy',
    });
    expect(indepReg.status).toBe(201);
    const indepToken = indepReg.body.token;
    const indepOrgId = indepReg.body.user.orgId;

    // 1. Class creation rejects foreign schoolId for both Oakridge teacher and Indie teacher
    expect(
      (
        await request(app)
          .post('/api/classes')
          .set('Authorization', `Bearer ${teacherAToken}`)
          .send({ name: 'Spoofed Maple Class', schoolId: 'org_maple_middle' })
      ).status
    ).toBe(403);

    expect(
      (
        await request(app)
          .post('/api/classes')
          .set('Authorization', `Bearer ${indepToken}`)
          .send({ name: 'Spoofed Oakridge Class', schoolId: 'org_oakridge_high' })
      ).status
    ).toBe(403);

    // Valid class by Indie teacher stays isolated to their org_sch_ind_* workspace
    const indieClass = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${indepToken}`)
      .send({ name: 'Indie Physics 101' });
    expect(indieClass.status).toBe(201);
    expect(indieClass.body.schoolId).toBe(indepOrgId);

    // 2. Resources reject foreign schoolId, districtId, and unauthorized visibility
    for (const badBody of [
      { title: 'Push To District', type: 'quiz', status: 'published', districtId: 'org_oakridge_district', visibility: 'district', questions: [] },
      { title: 'No District Membership', type: 'quiz', status: 'published', visibility: 'district', questions: [] },
      { title: 'Spoof School', type: 'quiz', status: 'published', schoolId: 'org_oakridge_high', visibility: 'school', questions: [] },
      { title: 'Self Verified', type: 'quiz', status: 'published', visibility: 'verified', questions: [] },
    ]) {
      const r = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${indepToken}`)
        .send(badBody);
      expect(r.status).toBe(403);
    }

    // Create private resource and ensure PUT cannot mutate ownership/tenant or escalate visibility
    const createdPrivate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${indepToken}`)
      .send({ title: 'Indie Quiz', type: 'quiz', status: 'published', visibility: 'private', questions: [] });
    expect(createdPrivate.status).toBe(201);
    expect(createdPrivate.body.districtId).toBeUndefined();

    const escalatedPut = await request(app)
      .put(`/api/resources/${createdPrivate.body.id}`)
      .set('Authorization', `Bearer ${indepToken}`)
      .send({ districtId: 'org_oakridge_district', visibility: 'district', ownerId: 'usr_teacher_1' });
    expect(escalatedPut.status).toBe(403);

    // Verify none of Indie teacher's content leaked into Oakridge teacher library
    const oakResList = await request(app)
      .get('/api/resources')
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(oakResList.status).toBe(200);
    expect(oakResList.body.some((r: any) => r.id === createdPrivate.body.id)).toBe(false);

    // Corporate trainer cannot attach school/district fields to resources
    expect(
      (
        await request(app)
          .post('/api/resources')
          .set('Authorization', `Bearer ${corpTrainerToken}`)
          .send({ title: 'Corp Spoof', schoolId: 'org_oakridge_high', visibility: 'school', questions: [] })
      ).status
    ).toBe(403);

    // 3. Courses reject foreign schoolId/districtId/orgId on POST and PUT
    expect(
      (
        await request(app)
          .post('/api/courses')
          .set('Authorization', `Bearer ${indepToken}`)
          .send({ title: 'Spoofed Course', schoolId: 'org_oakridge_high', districtId: 'org_oakridge_district' })
      ).status
    ).toBe(403);

    const validCourse = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${indepToken}`)
      .send({ title: 'Indie Course', modules: [] });
    expect(validCourse.status).toBe(201);
    expect(validCourse.body.schoolId).toBe(indepOrgId);

    expect(
      (
        await request(app)
          .put(`/api/courses/${validCourse.body.id}`)
          .set('Authorization', `Bearer ${indepToken}`)
          .send({ title: 'Hijack', schoolId: 'org_oakridge_high', orgId: 'org_acme' })
      ).status
    ).toBe(403);

    // 4. Legitimate district_admin CAN publish district-visible resource and create in-district class
    const distResource = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${districtAdminToken}`)
      .send({ title: 'Oakridge USD Benchmark', type: 'quiz', status: 'published', visibility: 'district', questions: [] });
    expect(distResource.status).toBe(201);
    expect(distResource.body.districtId).toBe('org_oakridge_district');

    const distClass = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${districtAdminToken}`)
      .send({ name: 'Maple Robotics', schoolId: 'org_maple_middle' });
    expect(distClass.status).toBe(201);
    expect(distClass.body.schoolId).toBe('org_maple_middle');
  });

  it('evicts demoted host sockets from host room before broadcasting answer-triggered host:state updates', async () => {
    const { token: teacherAToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

    const sessRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${teacherAToken}`)
      .send({ resourceId: 'res_edu_bio_1', mode: 'live_instructor' });
    expect(sessRes.status).toBe(201);
    const joinCode = sessRes.body.joinCode;

    const startRes = await request(app)
      .post(`/api/sessions/${joinCode}/start`)
      .set('Authorization', `Bearer ${teacherAToken}`);
    expect(startRes.status).toBe(200);

    const joinRes = await request(app)
      .post(`/api/sessions/${joinCode}/join`)
      .send({ name: 'Active Student', email: 'student.evict@oakridge.edu' });
    expect(joinRes.status).toBe(200);
    const playerToken = joinRes.body.playerToken;

    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, { cors: { origin: '*' } });
    initSessionSocket(io);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;

    const hostSock = ioClient(`http://127.0.0.1:${port}`, {
      auth: { token: teacherAToken },
      transports: ['websocket'],
    });
    const playerSock = ioClient(`http://127.0.0.1:${port}`, {
      auth: { playerToken },
      transports: ['websocket'],
    });

    try {
      await new Promise<void>((resolve, reject) => {
        hostSock.once('host:state', () => resolve());
        hostSock.once('session:error', (e: any) => reject(new Error(e.error)));
        hostSock.emit('join-session', { sessionCode: joinCode, role: 'host' });
      });

      await new Promise<void>((resolve, reject) => {
        playerSock.once('player:state', () => resolve());
        playerSock.once('session:error', (e: any) => reject(new Error(e.error)));
        playerSock.emit('join-session', { sessionCode: joinCode, playerToken });
      });

      // Demote host in MongoDB while hostSock stays idle in the room
      await User.updateOne({ id: 'usr_teacher_1' }, { $set: { role: 'student' } });

      let receivedHostStateAfterDemotion = false;
      hostSock.on('host:state', () => {
        receivedHostStateAfterDemotion = true;
      });

      const revokedErrPromise = new Promise<any>((resolve) => {
        hostSock.once('session:error', resolve);
      });

      const answerResultPromise = new Promise<any>((resolve) => {
        playerSock.once('answer:result', resolve);
      });

      playerSock.emit('submit-answer', {
        sessionCode: joinCode,
        playerToken,
        questionId: 'q_bio_1',
        selectedOptionIds: ['bio_o1'],
        timeSpentSeconds: 9,
      });

      const [ansRes, revokedErr] = await Promise.all([answerResultPromise, revokedErrPromise]);
      expect(ansRes.isCorrect).toBe(true);
      expect(revokedErr.error).toMatch(/403|revoked|Forbidden/i);

      await new Promise((r) => setTimeout(r, 100));
      expect(receivedHostStateAfterDemotion).toBe(false);
    } finally {
      await User.updateOne({ id: 'usr_teacher_1' }, { $set: { role: 'teacher' } });
      hostSock.disconnect();
      playerSock.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
    }
  });
});

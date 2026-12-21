import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { io as ioClient } from 'socket.io-client';
import { createApp } from '../../server/app.js';
import { initSessionSocket } from '../../server/sockets/sessionSocket.js';
import { User } from '../../server/models/User.js';
import { startTestDb, stopTestDb, resetTestDb, loginAgent } from './helpers.js';

const app = createApp();

describe('Campus 3-Role Governance, Teacher Rights, Assignments, Grading & Learner Progress', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('authenticates all 3 seeded campus accounts and blocks legacy corporate/district endpoints', async () => {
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
    }

    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    for (const removedRoute of ['/api/groups', '/api/manager/overview', '/api/demo-requests']) {
      const res = await request(app)
        .get(removedRoute)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    }
  });

  it('serves real Admin dashboard & progress analytics, teacher authorization rights, and persisted campus settings', async () => {
    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const blockedDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(blockedDash.status).toBe(403);

    const dash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.kpis.totalTeachers).toBeGreaterThanOrEqual(2);
    expect(dash.body.kpis.pendingTeachers).toBeGreaterThanOrEqual(1);
    expect(dash.body.kpis.totalLearners).toBeGreaterThanOrEqual(2);
    expect(dash.body.kpis.totalClasses).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(dash.body.classProgress)).toBe(true);
    expect(Array.isArray(dash.body.courseProgress)).toBe(true);
    expect(Array.isArray(dash.body.learnerProgress)).toBe(true);

    const pendingTeacher = await User.findOne({ email: 'teacher2@quizbee.com' }).lean();
    expect(pendingTeacher).toBeTruthy();

    const { token: pendingToken } = await loginAgent(app, 'teacher2@quizbee.com', 'Teacher@123');
    const blockedQuiz = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({ title: 'Pending Blocked Quiz', type: 'quiz', status: 'draft', questions: [] });
    expect(blockedQuiz.status).toBe(403);

    const grantRes = await request(app)
      .patch(`/api/admin/users/${pendingTeacher!.id}/authorization`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        approvalStatus: 'active',
        teacherRights: {
          canCreateQuizzes: true,
          canEditQuizzes: true,
          canManageCourses: true,
          canManageClasses: true,
          canAssignWork: true,
          canHostLiveSessions: true,
          canUseAiStudio: false,
          canViewReports: true,
        },
      });
    expect(grantRes.status).toBe(200);
    expect(grantRes.body.user.approvalStatus).toBe('active');
    expect(grantRes.body.user.permissions).toContain('content.create');

    const nowAllowedQuiz = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({ title: 'Authorized Chemistry Quiz', type: 'quiz', status: 'draft', questions: [] });
    expect(nowAllowedQuiz.status).toBe(201);

    const revokeRes = await request(app)
      .patch(`/api/admin/users/${pendingTeacher!.id}/authorization`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        teacherRights: {
          canCreateQuizzes: false,
        },
      });
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.user.permissions).not.toContain('content.create');

    const blockedAgain = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${pendingToken}`)
      .send({ title: 'Revoked Quiz', type: 'quiz', status: 'draft', questions: [] });
    expect(blockedAgain.status).toBe(403);

    const settingsRes = await request(app)
      .patch('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Oakridge Science Academy',
        type: 'school',
        settings: { academicTerm: 'Spring 2027', requireTeacherApproval: true },
      });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.organization.name).toBe('Oakridge Science Academy');
    expect(settingsRes.body.organization.settings.academicTerm).toBe('Spring 2027');
  });

  it('supports minor class-code enrollment, class assignments, manual grading, and real learner course progression', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken, res: learnerLogin } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const clsRes = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Physics Lab 101', subject: 'Physics', gradeLevel: 'Grade 11' });
    expect(clsRes.status).toBe(201);
    const joinCode = clsRes.body.joinCode;
    expect(joinCode).toBeTruthy();

    const teacherJoinBlocked = await request(app)
      .post('/api/classes/join-by-code')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ joinCode });
    expect(teacherJoinBlocked.status).toBe(403);

    const minorJoin = await request(app)
      .post('/api/classes/join-by-code')
      .send({
        joinCode,
        name: 'Jordan Minor',
        username: 'jordan_phy1',
        password: 'StudentPass!9',
        isMinor: true,
      });
    expect(minorJoin.status).toBe(201);
    expect(minorJoin.body.user.role).toBe('learner');
    expect(minorJoin.body.rolePortal).toBe('/learn');

    const enrollRes = await request(app)
      .post(`/api/classes/${clsRes.body.id}/roster`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ identifier: 'learner@quizbee.com' });
    expect(enrollRes.status).toBe(200);

    const quizRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Newton Laws Essay Check',
        type: 'quiz',
        status: 'published',
        visibility: 'org',
        questions: [
          {
            id: 'q_open_phys',
            type: 'open_ended',
            prompt: 'Explain inertia in your own words.',
            points: 100,
            timeLimitSeconds: 60,
            options: [],
          },
        ],
      });
    expect(quizRes.status).toBe(201);

    const assignRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        resourceId: quizRes.body.id,
        classId: clsRes.body.id,
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        mandatory: true,
        passingScorePercent: 70,
      });
    expect(assignRes.status).toBe(201);
    expect(assignRes.body.assignedCount).toBe(2);
    const learnerAssignment = assignRes.body.assignments.find(
      (a: any) => a.assigneeId === learnerLogin.body.user.id
    );
    expect(learnerAssignment).toBeTruthy();

    const selfPlay = await request(app)
      .post('/api/sessions/self-play')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ resourceId: quizRes.body.id, assignmentId: learnerAssignment.id });
    expect(selfPlay.status).toBe(201);

    await request(app)
      .post(`/api/sessions/${selfPlay.body.session.joinCode}/answer`)
      .set('x-player-token', selfPlay.body.playerToken)
      .send({
        questionId: 'q_open_phys',
        textAnswer: 'An object remains at rest or uniform motion unless acted on by a net force.',
      });

    const completeRes = await request(app)
      .post(`/api/sessions/${selfPlay.body.session.joinCode}/complete-self`)
      .set('x-player-token', selfPlay.body.playerToken)
      .send({});
    expect(completeRes.status).toBe(200);

    const pendingRes = await request(app)
      .get('/api/reports/pending-grading')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(pendingRes.status).toBe(200);
    const attemptToGrade = pendingRes.body.find((a: any) => a.resourceId === quizRes.body.id);
    expect(attemptToGrade).toBeTruthy();

    const gradeRes = await request(app)
      .patch(`/api/reports/attempts/${attemptToGrade.id}/grade`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        questionId: 'q_open_phys',
        awardedPoints: 95,
        isCorrect: true,
        feedback: 'Clear explanation!',
      });
    expect(gradeRes.status).toBe(200);
    expect(gradeRes.body.attempt.score).toBe(95);
    expect(gradeRes.body.attempt.accuracyPercent).toBe(100);
    expect(gradeRes.body.attempt.needsManualGrading).toBe(false);

    const learnDash = await request(app)
      .get('/api/learn/dashboard')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(learnDash.status).toBe(200);
    const updatedAsgn = learnDash.body.assignments.find((a: any) => a.id === learnerAssignment.id);
    expect(updatedAsgn?.status).toBe('completed');
    expect(updatedAsgn?.scorePercent).toBe(100);
    expect(Array.isArray(learnDash.body.courses)).toBe(true);
    if (learnDash.body.courses.length > 0) {
      expect(Array.isArray(learnDash.body.courses[0].moduleProgress)).toBe(true);
    }
  });

  it('evicts a teacher socket from host room when Admin revokes live-session rights mid-session', async () => {
    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer);
    initSessionSocket(io);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;
    const url = `http://127.0.0.1:${port}`;

    try {
      const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
      const { token: teacherToken, res: teacherLogin } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

      const resCreate = await request(app)
        .post('/api/resources')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({
          title: 'Eviction Drill Quiz',
          type: 'quiz',
          status: 'published',
          questions: [
            {
              id: 'q_ev_1',
              type: 'multiple_choice',
              prompt: '2+2=?',
              points: 100,
              timeLimitSeconds: 30,
              options: [
                { id: 'o1', text: '4', isCorrect: true },
                { id: 'o2', text: '5', isCorrect: false },
              ],
            },
          ],
        });
      expect(resCreate.status).toBe(201);

      const sessCreate = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ resourceId: resCreate.body.id, mode: 'live_instructor' });
      expect(sessCreate.status).toBe(201);
      const joinCode = sessCreate.body.joinCode;

      const joinPlayer = await request(app)
        .post(`/api/sessions/${joinCode}/join`)
        .send({ name: 'Alex Learner' });
      expect(joinPlayer.status).toBe(200);

      const hostSock = ioClient(url, { auth: { token: teacherToken }, transports: ['websocket'] });
      const playerSock = ioClient(url, {
        auth: { playerToken: joinPlayer.body.playerToken },
        transports: ['websocket'],
      });

      await new Promise<void>((resolve) => hostSock.on('connect', () => resolve()));
      await new Promise<void>((resolve) => playerSock.on('connect', () => resolve()));

      await new Promise<void>((resolve) => {
        hostSock.once('host:state', () => resolve());
        hostSock.emit('join-session', { sessionCode: joinCode, role: 'host' });
      });
      await new Promise<void>((resolve) => {
        playerSock.once('player:state', () => resolve());
        playerSock.emit('join-session', { sessionCode: joinCode, playerToken: joinPlayer.body.playerToken });
      });
      await new Promise<void>((resolve) => {
        playerSock.once('player:state', () => resolve());
        hostSock.emit('start-session', { sessionCode: joinCode });
      });

      const revokeHost = await request(app)
        .patch(`/api/admin/users/${teacherLogin.body.user.id}/authorization`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ teacherRights: { canHostLiveSessions: false } });
      expect(revokeHost.status).toBe(200);

      let hostReceivedAfterRevoke = false;
      hostSock.on('host:state', () => {
        hostReceivedAfterRevoke = true;
      });

      const evictionPromise = new Promise<void>((resolve) => {
        hostSock.once('session:error', () => resolve());
      });

      await new Promise<void>((resolve) => {
        playerSock.once('answer:result', () => resolve());
        playerSock.emit('submit-answer', {
          sessionCode: joinCode,
          questionId: 'q_ev_1',
          selectedOptionIds: ['o1'],
        });
      });

      await evictionPromise;
      expect(hostReceivedAfterRevoke).toBe(false);

      hostSock.disconnect();
      playerSock.disconnect();
    } finally {
      io.close();
      httpServer.close();
    }
  });

  it('prevents assignment score forgery, guards admin self-lockout, and rewards student XP/Coins', async () => {
    const { token: adminToken, res: adminRes } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const adminUser = adminRes.body.user;
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken, res: learnerRes } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');
    const learnerUser = learnerRes.body.user;

    // Admin self-lockout protection
    const selfDemote = await request(app)
      .patch(`/api/admin/users/${adminUser.id}/authorization`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'learner' });
    expect(selfDemote.status).toBe(400);

    const selfSuspend = await request(app)
      .patch(`/api/admin/users/${adminUser.id}/authorization`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'suspended' });
    expect(selfSuspend.status).toBe(400);

    const selfRoleChange = await request(app)
      .patch(`/api/auth/users/${adminUser.id}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newRole: 'teacher' });
    expect(selfRoleChange.status).toBe(400);

    // Scored quiz assignment cannot be forged via /assignments/:id/complete without an attempt
    const quizRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Scored Security Check',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_sec_1',
            type: 'true_false',
            prompt: 'HTTPS encrypts data in transit.',
            points: 100,
            timeLimitSeconds: 20,
            options: [
              { id: 't1', text: 'True', isCorrect: true },
              { id: 't2', text: 'False', isCorrect: false },
            ],
          },
        ],
      });
    expect(quizRes.status).toBe(201);

    const quizAssign = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        resourceId: quizRes.body.id,
        assigneeIds: [learnerUser.id],
      });
    expect(quizAssign.status).toBe(201);
    const quizAsgnId = quizAssign.body.assignments[0].id;

    const forgeAttempt = await request(app)
      .post(`/api/learn/assignments/${quizAsgnId}/complete`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ scorePercent: 100 });
    expect(forgeAttempt.status).toBe(403);

    // Ungraded flashcards assignment completes legitimately and awards XP/Coins
    const deckRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Genetics Flashcards',
        type: 'flashcards',
        status: 'published',
        flashcards: [{ id: 'fc_1', front: 'DNA', back: 'Deoxyribonucleic acid' }],
        questions: [],
      });
    expect(deckRes.status).toBe(201);

    const deckAssign = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        resourceId: deckRes.body.id,
        assigneeIds: [learnerUser.id],
      });
    expect(deckAssign.status).toBe(201);
    const deckAsgnId = deckAssign.body.assignments[0].id;

    const initialDash = await request(app)
      .get('/api/learn/dashboard')
      .set('Authorization', `Bearer ${learnerToken}`);
    const beforeXp = Number(initialDash.body.profile.xp || 0);

    const completeDeck = await request(app)
      .post(`/api/learn/assignments/${deckAsgnId}/complete`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({});
    expect(completeDeck.status).toBe(200);
    expect(completeDeck.body.assignment.status).toBe('completed');

    const afterDash = await request(app)
      .get('/api/learn/dashboard')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(afterDash.body.profile.xp).toBeGreaterThan(beforeXp);
  });
});

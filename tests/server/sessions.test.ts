import http from 'http';
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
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
import { gradeQuestionResponse } from '../../server/grading/index.js';
import { Attempt } from '../../server/models/Attempt.js';
import { sessionRepo } from '../../server/repositories/sessionRepo.js';

describe('Phase 1: Grading, PlayerToken Security, Real Reports & Socket Room Isolation', () => {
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

  it('grades all 10 Phase 1 question types cleanly on the server', () => {
    // 1. multiple_choice
    const mc = gradeQuestionResponse(
      {
        type: 'multiple_choice',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 'a', text: 'A', isCorrect: true },
          { id: 'b', text: 'B', isCorrect: false },
        ],
      },
      { selectedOptionIds: ['a'] },
      { timeSpentSeconds: 30 }
    );
    expect(mc.correct).toBe(true);
    expect(mc.pointsEarned).toBe(100);

    // 2. multiple_select (partial credit & full)
    const msPartial = gradeQuestionResponse(
      {
        type: 'multiple_select',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 'a', text: 'A', isCorrect: true },
          { id: 'b', text: 'B', isCorrect: true },
          { id: 'c', text: 'C', isCorrect: false },
        ],
      },
      { selectedOptionIds: ['a'] },
      { timeSpentSeconds: 30 }
    );
    expect(msPartial.correct).toBe(false);
    expect(msPartial.credit).toBe(0.5);
    expect(msPartial.pointsEarned).toBe(50);

    // 3. true_false
    const tf = gradeQuestionResponse(
      {
        type: 'true_false',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 't', text: 'True', isCorrect: true },
          { id: 'f', text: 'False', isCorrect: false },
        ],
      },
      { selectedOptionIds: ['f'] },
      { timeSpentSeconds: 10 }
    );
    expect(tf.correct).toBe(false);
    expect(tf.pointsEarned).toBe(0);

    // 4. short_text
    const st = gradeQuestionResponse(
      {
        type: 'short_text',
        points: 100,
        timeLimitSeconds: 30,
        options: [{ id: 's1', text: 'OAuth 2.0', isCorrect: true }],
      },
      { textAnswer: '  oauth 2.0 ' },
      { timeSpentSeconds: 30 }
    );
    expect(st.correct).toBe(true);

    // 5. reorder
    const reord = gradeQuestionResponse(
      {
        type: 'reorder',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 'step1', text: 'Detect' },
          { id: 'step2', text: 'Contain' },
          { id: 'step3', text: 'Recover' },
        ],
      },
      { orderedIds: ['step1', 'step2', 'step3'] },
      { timeSpentSeconds: 30 }
    );
    expect(reord.correct).toBe(true);

    // 6. matching
    const match = gradeQuestionResponse(
      {
        type: 'matching',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 'm1', text: 'TLS', matchTarget: 'Encryption in transit' },
          { id: 'm2', text: 'RBAC', matchTarget: 'Role access control' },
        ],
      },
      { matchingPairs: { m1: 'Encryption in transit', m2: 'Role access control' } },
      { timeSpentSeconds: 30 }
    );
    expect(match.correct).toBe(true);

    // 7. categorize
    const cat = gradeQuestionResponse(
      {
        type: 'categorize',
        points: 100,
        timeLimitSeconds: 30,
        options: [
          { id: 'c1', text: 'Phishing', category: 'Social' },
          { id: 'c2', text: 'XSS', category: 'Technical' },
        ],
      },
      { categoryAssignments: { c1: 'Social', c2: 'Technical' } },
      { timeSpentSeconds: 30 }
    );
    expect(cat.correct).toBe(true);

    // 8-10. ungraded participation types
    for (const type of ['poll', 'word_cloud', 'slide']) {
      const res = gradeQuestionResponse({ type, points: 50, timeLimitSeconds: 30, options: [] }, {}, { timeSpentSeconds: 30 });
      expect(res.correct).toBe(true);
      expect(res.credit).toBe(1);
    }
  });

  it('enforces playerToken, rejects participantId spoofing, hides answer keys publicly, and builds genuine reports', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');

    // Trainer creates quiz
    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Live Token Security Quiz',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_sec_1',
            type: 'multiple_choice',
            prompt: 'Which HTTP cookie attribute prevents JS access?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'opt_right', text: 'httpOnly', isCorrect: true },
              { id: 'opt_wrong', text: 'SameOrigin', isCorrect: false },
            ],
          },
        ],
      });
    expect(resCreate.status).toBe(201);

    // Trainer creates & starts session
    const sessCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'live_instructor' });
    expect(sessCreate.status).toBe(201);
    const code = sessCreate.body.joinCode;

    const startRes = await request(app)
      .post(`/api/sessions/${code}/start`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(startRes.status).toBe(200);

    // Two players join
    const join1 = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Player One', avatar: '🐝' });
    const join2 = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Player Two', avatar: '🦊' });
    expect(join1.status).toBe(200);
    expect(join2.status).toBe(200);
    expect(join1.body.playerToken).toBeTruthy();

    // Public session GET must NOT contain any leaked answer fields
    const publicSession = await request(app).get(`/api/sessions/${code}`);
    expect(publicSession.status).toBe(200);
    expect(
      containsKeyDeep(publicSession.body, ['isCorrect', 'answerKey', 'matchTarget', 'category', 'rubric', 'explanation'])
    ).toBeNull();

    // Unauthenticated answer without playerToken -> 401
    const noTokenAns = await request(app).post(`/api/sessions/${code}/answer`).send({
      questionId: 'q_sec_1',
      selectedOptionIds: ['opt_right'],
    });
    expect(noTokenAns.status).toBe(401);

    // Spoofed participantId -> 403
    const spoofAns = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', join1.body.playerToken)
      .send({
        participantId: join2.body.participantId,
        questionId: 'q_sec_1',
        selectedOptionIds: ['opt_right'],
      });
    expect(spoofAns.status).toBe(403);

    // Legitimate answers: Player 1 correct, Player 2 incorrect
    const ans1 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', join1.body.playerToken)
      .send({
        questionId: 'q_sec_1',
        selectedOptionIds: ['opt_right'],
        timeSpentSeconds: 15,
      });
    expect(ans1.status).toBe(200);
    expect(ans1.body.isCorrect).toBe(true);
    expect(ans1.body.pointsEarned).toBeGreaterThan(0);

    const ans2 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', join2.body.playerToken)
      .send({
        questionId: 'q_sec_1',
        selectedOptionIds: ['opt_wrong'],
        timeSpentSeconds: 20,
      });
    expect(ans2.status).toBe(200);
    expect(ans2.body.isCorrect).toBe(false);
    expect(ans2.body.pointsEarned).toBe(0);

    // End session & verify genuine persisted Report & Attempt documents
    const endRes = await request(app)
      .post(`/api/sessions/${code}/end`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(endRes.status).toBe(200);
    const report = endRes.body.report;
    expect(report).toBeTruthy();
    expect(report.totalParticipants).toBe(2);
    expect(report.averageScorePercent).toBe(50);
    expect(report.questionBreakdown[0].correctPercent).toBe(50);
    expect(report.questionBreakdown[0].distractorCounts).toEqual({
      httpOnly: 1,
      SameOrigin: 1,
    });

    const attempts = await Attempt.find({ sessionId: sessCreate.body.id }).lean();
    expect(attempts.length).toBe(2);
  });

  it('isolates host:state vs player:state socket rooms and blocks unauthorized host joins', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Socket Room Quiz',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_sock_1',
            type: 'multiple_choice',
            prompt: '2+2?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'o4', text: '4', isCorrect: true },
              { id: 'o5', text: '5', isCorrect: false },
            ],
          },
          {
            id: 'q_sock_2',
            type: 'multiple_choice',
            prompt: 'Future question 3+3?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'o6', text: '6', isCorrect: true },
              { id: 'o7', text: '7', isCorrect: false },
            ],
          },
        ],
      });
    const sessCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'live_instructor' });
    const code = sessCreate.body.joinCode;

    const p1Join = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Alice' });
    const p2Join = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Bob' });

    // Start ephemeral Socket.io server on random port 0
    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, { cors: { origin: '*' } });
    initSessionSocket(io);

    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;
    const url = `http://127.0.0.1:${port}`;

    const hostSocket = ioClient(url, { auth: { token: trainerToken }, transports: ['websocket'] });
    const p1Socket = ioClient(url, { auth: { playerToken: p1Join.body.playerToken }, transports: ['websocket'] });
    const rogueHostSocket = ioClient(url, { auth: { token: learnerToken }, transports: ['websocket'] });

    try {
      // Rogue learner trying to join as host must get session:error
      const rogueErr = await new Promise<any>((resolve) => {
        rogueHostSocket.on('session:error', resolve);
        rogueHostSocket.emit('join-session', { sessionCode: code, role: 'host' });
      });
      expect(rogueErr.error).toMatch(/Forbidden/i);

      // Host joins -> receives host:state WITH isCorrect
      const hostState = await new Promise<any>((resolve) => {
        hostSocket.on('host:state', resolve);
        hostSocket.emit('join-session', { sessionCode: code, role: 'host' });
      });
      expect(hostState.resource.questions[0].options[0].isCorrect).toBe(true);

      // Player 1 joins -> receives player:state WITHOUT isCorrect and WITHOUT Player 2 answers
      const p1StatePromise = new Promise<any>((resolve) => {
        p1Socket.once('player:state', resolve);
      });
      p1Socket.emit('join-session', {
        sessionCode: code,
        playerToken: p1Join.body.playerToken,
        role: 'learner',
      });
      const p1State = await p1StatePromise;
      expect(
        containsKeyDeep(p1State.resource, ['isCorrect', 'answerKey', 'matchTarget', 'category'])
      ).toBeNull();
      expect(p1State.participants[p2Join.body.participantId].answers).toBeUndefined();
      expect(p1State.participants[p2Join.body.participantId].email).toBeUndefined();

      // Submitting before host starts session must error
      const earlyErr = await new Promise<any>((resolve) => {
        p1Socket.once('session:error', resolve);
        p1Socket.emit('submit-answer', {
          sessionCode: code,
          questionId: 'q_sock_1',
          selectedOptionIds: ['o4'],
        });
      });
      expect(earlyErr.error).toMatch(/not started/i);

      const waitForPlayerState = (predicate: (s: any) => boolean) =>
        new Promise<any>((resolve) => {
          const handler = (s: any) => {
            if (predicate(s)) {
              p1Socket.off('player:state', handler);
              resolve(s);
            }
          };
          p1Socket.on('player:state', handler);
        });

      // Host starts session -> Player 1 receives in_progress state
      const startedStatePromise = waitForPlayerState((s) => s.status === 'in_progress');
      hostSocket.emit('start-session', { sessionCode: code });
      const startedState = await startedStatePromise;
      expect(startedState.status).toBe('in_progress');

      // Player 1 submits via socket -> receives private answer:result
      const answerResultPromise = new Promise<any>((resolve) => {
        p1Socket.once('answer:result', resolve);
      });
      p1Socket.emit('submit-answer', {
        sessionCode: code,
        questionId: 'q_sock_1',
        selectedOptionIds: ['o4'],
        timeSpentSeconds: 10,
      });
      const answerResult = await answerResultPromise;
      expect(answerResult.isCorrect).toBe(true);
      expect(answerResult.pointsEarned).toBeGreaterThan(0);

      // Host reveals current question -> ONLY Q1 reveals key; future Q2 stays stripped!
      const revealedStatePromise = waitForPlayerState((s) => s.showQuestionAnswers === true);
      hostSocket.emit('reveal-answers', { sessionCode: code });
      const revealedState = await revealedStatePromise;
      expect(revealedState.resource.questions[0].options[0].isCorrect).toBe(true);
      expect(
        containsKeyDeep(revealedState.resource.questions[1], ['isCorrect', 'answerKey'])
      ).toBeNull();
    } finally {
      hostSocket.disconnect();
      p1Socket.disconnect();
      rogueHostSocket.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
    }
  });

  it('preserves every participant and answer under 15-way concurrent joins and answers', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Concurrency Stress Quiz',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_conc_1',
            type: 'multiple_choice',
            prompt: 'Parallel safety check?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'c_yes', text: 'Atomic $set', isCorrect: true },
              { id: 'c_no', text: 'Read-Modify-Write', isCorrect: false },
            ],
          },
        ],
      });

    const sessCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'live_participant' });
    const code = sessCreate.body.joinCode;

    // 15 students join simultaneously
    const joinResponses = await Promise.all(
      Array.from({ length: 15 }, (_, idx) =>
        request(app)
          .post(`/api/sessions/${code}/join`)
          .send({ name: `Student ${idx + 1}`, avatar: '🐝' })
      )
    );
    expect(joinResponses.every((r) => r.status === 200)).toBe(true);

    // Start session & submit all 15 answers simultaneously
    await request(app)
      .post(`/api/sessions/${code}/start`)
      .set('Authorization', `Bearer ${trainerToken}`);

    const answerResponses = await Promise.all(
      joinResponses.map((jr, idx) =>
        request(app)
          .post(`/api/sessions/${code}/answer`)
          .set('x-player-token', jr.body.playerToken)
          .send({
            questionId: 'q_conc_1',
            selectedOptionIds: [idx % 2 === 0 ? 'c_yes' : 'c_no'],
            timeSpentSeconds: 10,
          })
      )
    );
    expect(answerResponses.every((r) => r.status === 200)).toBe(true);

    // Verify all 15 participants & all 15 answers survived in DB
    const hostView = await request(app)
      .get(`/api/sessions/${code}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    const participants = Object.values(hostView.body.participants || {}) as any[];
    expect(participants).toHaveLength(15);
    const answered = participants.filter((p) => Boolean(p.answers?.q_conc_1));
    expect(answered).toHaveLength(15);
  });

  it('allows learners to self-launch published activities, blocks draft self-play, and creates real completion reports', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const draftRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ title: 'Draft Hidden', type: 'quiz', status: 'draft', questions: [] });

    const blockedDraft = await request(app)
      .post('/api/sessions/self-play')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ resourceId: draftRes.body.id });
    expect(blockedDraft.status).toBe(403);

    const pubRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Self-Paced Compliance Module',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_sp_1',
            type: 'multiple_choice',
            prompt: 'Best MFA practice?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'sp_yes', text: 'FIDO2 / WebAuthn', isCorrect: true },
              { id: 'sp_no', text: 'Shared PIN', isCorrect: false },
            ],
          },
        ],
      });

    const launchRes = await request(app)
      .post('/api/sessions/self-play')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ resourceId: pubRes.body.id, avatar: '🐝', assignmentId: 'asgn_1' });
    expect(launchRes.status).toBe(201);
    expect(launchRes.body.playerToken).toBeTruthy();
    expect(launchRes.body.session.status).toBe('in_progress');
    expect(launchRes.body.session.mode).toBe('live_participant');
    expect(launchRes.body.session.selfPlay).toBe(true);
    expect(containsKeyDeep(launchRes.body.resource, ['isCorrect', 'answerKey'])).toBeNull();

    const code = launchRes.body.session.joinCode;

    // Self-play session must NOT appear in trainer session list, and others cannot join it
    const trainerSessions = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerSessions.status).toBe(200);
    expect(trainerSessions.body.some((s: any) => s.joinCode === code)).toBe(false);

    const otherJoin = await request(app)
      .post(`/api/sessions/${code}/join`)
      .send({ name: 'Intruder' });
    expect(otherJoin.status).toBe(403);

    const ansRes = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', launchRes.body.playerToken)
      .send({
        questionId: 'q_sp_1',
        selectedOptionIds: ['sp_yes'],
        timeSpentSeconds: 12,
      });
    expect(ansRes.status).toBe(200);
    expect(ansRes.body.isCorrect).toBe(true);

    const completeRes = await request(app)
      .post(`/api/sessions/${code}/complete-self`)
      .set('x-player-token', launchRes.body.playerToken)
      .send({});
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.session.status).toBe('completed');
    expect(completeRes.body.report.averageScorePercent).toBe(100);
    expect(completeRes.body.assignment).toBeTruthy();
    expect(completeRes.body.assignment.id).toBe('asgn_1');
    expect(completeRes.body.assignment.status).toBe('completed');
    expect(completeRes.body.assignment.scorePercent).toBe(100);

    // Self-play report must stay filtered out of trainer reports list
    const trainerReports = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerReports.status).toBe(200);
    expect(trainerReports.body.some((r: any) => r.id === completeRes.body.report.id)).toBe(false);
  });

  it('catches DB errors inside Socket.io handlers and emits sanitized session:error instead of crashing', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, { cors: { origin: '*' } });
    initSessionSocket(io);

    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;
    const client = ioClient(`http://127.0.0.1:${port}`, {
      auth: { token: trainerToken },
      transports: ['websocket'],
    });

    const spy = vi
      .spyOn(sessionRepo, 'findByCodeOrId')
      .mockRejectedValueOnce(new Error('mongodb://secret-internal-host:27017 timed out'));

    try {
      const sockErr = await new Promise<any>((resolve) => {
        client.once('session:error', resolve);
        client.emit('join-session', { sessionCode: 'QUIZ88', role: 'host' });
      });
      expect(sockErr.error).not.toMatch(/secret-internal-host|27017/i);
      expect(sockErr.error).toMatch(/Session action failed/i);
    } finally {
      spy.mockRestore();
      client.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
    }
  });

  it('always returns a participants object on newly created sessions and host GET /api/sessions/:code', async () => {
    const { token: trainerToken } = await loginAgent(app, 'trainer@quizbee.com', 'Trainer@123');
    const createRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: 'res_sec_2026', mode: 'live_instructor' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.participants).toEqual({});

    const hostGet = await request(app)
      .get(`/api/sessions/${createRes.body.joinCode}`)
      .set('Authorization', `Bearer ${trainerToken}`);

    expect(hostGet.status).toBe(200);
    expect(hostGet.body.participants).toEqual({});
  });
});

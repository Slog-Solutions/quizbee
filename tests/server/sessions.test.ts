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
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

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

    // Legitimate answers while test is in progress: returns neutral recorded ack (no score/correctness leak during attempt)
    const ans1 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', join1.body.playerToken)
      .send({
        questionId: 'q_sec_1',
        selectedOptionIds: ['opt_right'],
        timeSpentSeconds: 15,
      });
    expect(ans1.status).toBe(200);
    expect(ans1.body.recorded).toBe(true);
    expect(ans1.body.isCorrect).toBeUndefined();
    expect(ans1.body.pointsEarned).toBeUndefined();
    expect(ans1.body.participant?.score).toBeUndefined();

    const ans2 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', join2.body.playerToken)
      .send({
        questionId: 'q_sec_1',
        selectedOptionIds: ['opt_wrong'],
        timeSpentSeconds: 20,
      });
    expect(ans2.status).toBe(200);
    expect(ans2.body.recorded).toBe(true);
    expect(ans2.body.isCorrect).toBeUndefined();
    expect(ans2.body.pointsEarned).toBeUndefined();
    expect(ans2.body.participant?.score).toBeUndefined();

    // In-progress GET also hides learner score/answers until test ends
    const midSessionView = await request(app)
      .get(`/api/sessions/${code}`)
      .set('x-player-token', join1.body.playerToken);
    expect(midSessionView.status).toBe(200);
    expect(midSessionView.body.participants[join1.body.participantId].score).toBeUndefined();
    expect(midSessionView.body.participants[join1.body.participantId].answers).toBeUndefined();

    // End session -> now verified scores, correct counts, Report & Attempt documents are available
    const endRes = await request(app)
      .post(`/api/sessions/${code}/end`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(endRes.status).toBe(200);
    const report = endRes.body.report;
    expect(report).toBeTruthy();
    expect(report.totalParticipants).toBe(2);
    expect(report.averageScorePercent).toBe(50);

    const postSubmitView1 = await request(app)
      .get(`/api/sessions/${code}`)
      .set('x-player-token', join1.body.playerToken);
    expect(postSubmitView1.status).toBe(200);
    expect(postSubmitView1.body.participants[join1.body.participantId].score).toBeGreaterThan(0);
    expect(postSubmitView1.body.participants[join1.body.participantId].answers.q_sec_1.isCorrect).toBe(true);
    expect(report.questionBreakdown[0].correctPercent).toBe(50);
    expect(report.questionBreakdown[0].distractorCounts).toEqual({
      httpOnly: 1,
      SameOrigin: 1,
    });

    const attempts = await Attempt.find({ sessionId: sessCreate.body.id }).lean();
    expect(attempts.length).toBe(2);
  });

  it('isolates host:state vs player:state socket rooms and blocks unauthorized host joins', async () => {
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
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

      // Player 1 submits via socket -> receives neutral answer:result (no score/isCorrect leak mid-test)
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
      expect(answerResult.recorded).toBe(true);
      expect(answerResult.isCorrect).toBeUndefined();
      expect(answerResult.pointsEarned).toBeUndefined();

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
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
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
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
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
    expect(ansRes.body.recorded).toBe(true);
    expect(ansRes.body.isCorrect).toBeUndefined();

    const completeRes = await request(app)
      .post(`/api/sessions/${code}/complete-self`)
      .set('x-player-token', launchRes.body.playerToken)
      .send({});
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.session.status).toBe('completed');
    expect(completeRes.body.session.participants[launchRes.body.participantId].answers.q_sp_1.isCorrect).toBe(true);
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
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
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

  it('pushes live host:player-activity and HTTP answer host:state updates to host socket room', async () => {
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Live Activity Quiz',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_act_1',
            type: 'multiple_select',
            prompt: 'Select Mars.',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'ms_1', text: 'Mars', isCorrect: true },
              { id: 'ms_2', text: 'Venus', isCorrect: false },
            ],
          },
        ],
      });
    expect(resCreate.status).toBe(201);

    const sessCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'live_instructor' });
    expect(sessCreate.status).toBe(201);
    const code = sessCreate.body.joinCode;

    const p1Join = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Nina' });

    const httpServer = http.createServer(app);
    const io = new SocketIOServer(httpServer, { cors: { origin: '*' } });
    initSessionSocket(io);
    app.set('io', io);

    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
    const port = (httpServer.address() as any).port;
    const url = `http://127.0.0.1:${port}`;

    const hostSocket = ioClient(url, { auth: { token: trainerToken }, transports: ['websocket'] });
    const playerSocket = ioClient(url, { auth: { playerToken: p1Join.body.playerToken }, transports: ['websocket'] });

    try {
      await new Promise<void>((resolve) => {
        hostSocket.once('host:state', () => resolve());
        hostSocket.emit('join-session', { sessionCode: code, role: 'host' });
      });

      await new Promise<void>((resolve) => {
        playerSocket.once('player:state', () => resolve());
        playerSocket.emit('join-session', {
          sessionCode: code,
          playerToken: p1Join.body.playerToken,
          role: 'learner',
        });
      });

      await request(app)
        .post(`/api/sessions/${code}/start`)
        .set('Authorization', `Bearer ${trainerToken}`)
        .send({});

      let playerSawHostActivity = false;
      playerSocket.on('host:player-activity', () => {
        playerSawHostActivity = true;
      });

      const activityEvent = await new Promise<any>((resolve) => {
        hostSocket.once('host:player-activity', resolve);
        playerSocket.emit('player-activity', {
          sessionCode: code,
          playerToken: p1Join.body.playerToken,
          questionId: 'q_act_1',
          active: true,
        });
      });

      expect(activityEvent.participantId).toBe(p1Join.body.participantId);
      expect(activityEvent.questionId).toBe('q_act_1');
      expect(activityEvent.active).toBe(true);
      expect(playerSawHostActivity).toBe(false);

      const hostAfterAnswerPromise = new Promise<any>((resolve) => {
        const handler = (state: any) => {
          if (state?.participants?.[p1Join.body.participantId]?.answers?.q_act_1) {
            hostSocket.off('host:state', handler);
            resolve(state);
          }
        };
        hostSocket.on('host:state', handler);
      });

      const answerRes = await request(app)
        .post(`/api/sessions/${code}/answer`)
        .set('x-player-token', p1Join.body.playerToken)
        .send({ questionId: 'q_act_1', selectedOptionIds: ['ms_1'], timeSpentSeconds: 7 });
      expect(answerRes.status).toBe(200);

      const pushedHostState = await hostAfterAnswerPromise;
      expect(pushedHostState.participants[p1Join.body.participantId].answers.q_act_1.isCorrect).toBe(true);
    } finally {
      app.set('io', undefined);
      hostSocket.disconnect();
      playerSocket.disconnect();
      await new Promise<void>((resolve) => io.close(() => resolve()));
    }
  });

  it('pauses and resumes active questions cleanly, preserves frozen remaining time, and blocks answers while paused', async () => {
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Pause Flow Quiz',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_pau_1',
            type: 'multiple_choice',
            prompt: 'Which gas do plants absorb during photosynthesis?',
            points: 100,
            timeLimitSeconds: 40,
            options: [
              { id: 'po1', text: 'Carbon Dioxide', isCorrect: true },
              { id: 'po2', text: 'Nitrogen', isCorrect: false },
            ],
          },
        ],
      });
    expect(resCreate.status).toBe(201);

    const sessCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'live_instructor' });
    const code = sessCreate.body.joinCode;

    const pJoin = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Sam' });
    const startRes = await request(app)
      .post(`/api/sessions/${code}/start`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({});
    expect(startRes.status).toBe(200);
    expect(startRes.body.session.isPaused).toBe(false);
    expect(startRes.body.session.remainingSecondsOnPause).toBe(40);

    const pauseRes = await request(app)
      .post(`/api/sessions/${code}/pause`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({ remainingSeconds: 18 });
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.session.isPaused).toBe(true);
    expect(pauseRes.body.session.remainingSecondsOnPause).toBe(18);

    const pausedAns = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', pJoin.body.playerToken)
      .send({ questionId: 'q_pau_1', selectedOptionIds: ['po1'], timeSpentSeconds: 10 });
    expect(pausedAns.status).toBe(409);

    const resumeRes = await request(app)
      .post(`/api/sessions/${code}/pause`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({});
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.session.isPaused).toBe(false);
    expect(resumeRes.body.session.remainingSecondsOnPause).toBe(18);

    const resumedAns = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', pJoin.body.playerToken)
      .send({ questionId: 'q_pau_1', selectedOptionIds: ['po1'], timeSpentSeconds: 10 });
    expect(resumedAns.status).toBe(200);
    expect(resumedAns.body.recorded).toBe(true);
    expect(resumedAns.body.isCorrect).toBeUndefined();

    // Blank display names are rejected cleanly on join
    const blankJoin = await request(app).post(`/api/sessions/${code}/join`).send({ name: '   ' });
    expect(blankJoin.status).toBe(400);

    // Completed sessions reject late join attempts cleanly
    const endRes = await request(app)
      .post(`/api/sessions/${code}/end`)
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({});
    expect(endRes.status).toBe(200);

    const lateJoin = await request(app).post(`/api/sessions/${code}/join`).send({ name: 'Late Student' });
    expect(lateJoin.status).toBe(409);
  });

  it('withholds per-question score & correctness while attempting quizzes/assignments/courses/live tests, and reveals final score + correct count only after full submission', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const resCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Cell Organelles Assessment',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_bio_post_1',
            type: 'multiple_choice',
            prompt: 'Which organelle synthesizes ATP?',
            points: 100,
            timeLimitSeconds: 30,
            explanation: 'Mitochondria generate ATP.',
            options: [
              { id: 'opt_mito', text: 'Mitochondria', isCorrect: true },
              { id: 'opt_golgi', text: 'Golgi Body', isCorrect: false },
            ],
          },
          {
            id: 'q_bio_post_2',
            type: 'multiple_choice',
            prompt: 'Which structure encloses a plant cell wall?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'opt_cell', text: 'Cellulose', isCorrect: true },
              { id: 'opt_keratin', text: 'Keratin', isCorrect: false },
            ],
          },
        ],
      });
    expect(resCreate.status).toBe(201);

    // 1. Self-paced quiz / assignment / course activity
    const selfPlayRes = await request(app)
      .post('/api/sessions/self-play')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ resourceId: resCreate.body.id });
    expect(selfPlayRes.status).toBe(201);
    const code = selfPlayRes.body.session.joinCode;
    const pid = selfPlayRes.body.participantId;

    // Answer Q1 (right) and Q2 (wrong) -> neither discloses score, correctness, or exact answer mid-test
    const ans1 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', selfPlayRes.body.playerToken)
      .send({ questionId: 'q_bio_post_1', selectedOptionIds: ['opt_mito'], timeSpentSeconds: 15 });
    expect(ans1.status).toBe(200);
    expect(ans1.body.recorded).toBe(true);
    expect(ans1.body.answeredCount).toBe(1);
    expect(ans1.body.isCorrect).toBeUndefined();
    expect(ans1.body.pointsEarned).toBeUndefined();
    expect(ans1.body.correctOptionIds).toBeUndefined();
    expect(ans1.body.correctAnswerText).toBeUndefined();
    expect(ans1.body.explanation).toBeUndefined();
    expect(ans1.body.participant?.score).toBeUndefined();

    const ans2 = await request(app)
      .post(`/api/sessions/${code}/answer`)
      .set('x-player-token', selfPlayRes.body.playerToken)
      .send({ questionId: 'q_bio_post_2', selectedOptionIds: ['opt_keratin'], timeSpentSeconds: 15 });
    expect(ans2.status).toBe(200);
    expect(ans2.body.recorded).toBe(true);
    expect(ans2.body.answeredCount).toBe(2);
    expect(ans2.body.isCorrect).toBeUndefined();
    expect(ans2.body.pointsEarned).toBeUndefined();

    // Still in progress -> GET /api/sessions/:code hides score and answers
    const midGet = await request(app)
      .get(`/api/sessions/${code}`)
      .set('x-player-token', selfPlayRes.body.playerToken);
    expect(midGet.status).toBe(200);
    expect(midGet.body.participants[pid].score).toBeUndefined();
    expect(midGet.body.participants[pid].answers).toBeUndefined();

    // Full submission -> NOW returns score, accuracy, and per-question correctness count
    const submitRes = await request(app)
      .post(`/api/sessions/${code}/complete-self`)
      .set('x-player-token', selfPlayRes.body.playerToken)
      .send({});
    expect(submitRes.status).toBe(200);
    const finishedP = submitRes.body.session.participants[pid];
    expect(finishedP.score).toBeGreaterThan(0);
    expect(finishedP.accuracyPercent).toBe(50);
    expect(Object.values(finishedP.answers).filter((a: any) => a.isCorrect).length).toBe(1);

    // 2. Async assignment mode also keeps feedback hidden mid-attempt and shows after completion
    const asyncSess = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ resourceId: resCreate.body.id, mode: 'async_assignment' });
    await request(app)
      .post(`/api/sessions/${asyncSess.body.joinCode}/start`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({});
    const asyncJoin = await request(app)
      .post(`/api/sessions/${asyncSess.body.joinCode}/join`)
      .send({ name: 'Async Student' });
    const asyncAns = await request(app)
      .post(`/api/sessions/${asyncSess.body.joinCode}/answer`)
      .set('x-player-token', asyncJoin.body.playerToken)
      .send({ questionId: 'q_bio_post_1', selectedOptionIds: ['opt_golgi'] });
    expect(asyncAns.status).toBe(200);
    expect(asyncAns.body.recorded).toBe(true);
    expect(asyncAns.body.isCorrect).toBeUndefined();
    expect(asyncAns.body.pointsEarned).toBeUndefined();

    const asyncSubmit = await request(app)
      .post(`/api/sessions/${asyncSess.body.joinCode}/complete-self`)
      .set('x-player-token', asyncJoin.body.playerToken)
      .send({});
    expect(asyncSubmit.status).toBe(200);
    expect(asyncSubmit.body.session.participants[asyncJoin.body.participantId].accuracyPercent).toBe(0);
    expect(asyncSubmit.body.session.participants[asyncJoin.body.participantId].answers.q_bio_post_1.isCorrect).toBe(false);
  });
});

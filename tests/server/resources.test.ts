import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  startTestDb,
  resetTestDb,
  stopTestDb,
  buildTestApp,
  loginAgent,
  containsKeyDeep,
} from './helpers';

describe('Phase 1: Resource CRUD & Zero-Leak Answer Serialization', () => {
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

  it('allows trainers to create/update resources while stripping answer keys and drafts from learners', async () => {
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    // Learner cannot create resources
    const forbiddenCreate = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ title: 'Unauthorized Quiz', type: 'quiz', status: 'published', questions: [] });
    expect(forbiddenCreate.status).toBe(403);

    // Trainer creates a draft quiz
    const draftRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Secret Draft Quiz',
        type: 'quiz',
        status: 'draft',
        questions: [
          {
            id: 'q_draft_1',
            type: 'multiple_choice',
            prompt: 'Pick A',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'o1', text: 'Answer A', isCorrect: true },
              { id: 'o2', text: 'Answer B', isCorrect: false },
            ],
          },
        ],
      });
    expect(draftRes.status).toBe(201);
    const draftId = draftRes.body.id;

    // Learner cannot view draft directly
    const learnerDraftGet = await request(app)
      .get(`/api/resources/${draftId}`)
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(learnerDraftGet.status).toBe(403);

    // Trainer creates a published quiz
    const pubRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Published Security Check',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_pub_1',
            type: 'multiple_choice',
            prompt: 'Which protocol encrypts in transit?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'o1', text: 'TLS 1.3', isCorrect: true },
              { id: 'o2', text: 'Plaintext FTP', isCorrect: false },
            ],
          },
        ],
      });
    expect(pubRes.status).toBe(201);
    const pubId = pubRes.body.id;

    // Trainer sees isCorrect
    const trainerGet = await request(app)
      .get(`/api/resources/${pubId}`)
      .set('Authorization', `Bearer ${trainerToken}`);
    expect(trainerGet.status).toBe(200);
    expect(trainerGet.body.questions[0].options[0].isCorrect).toBe(true);

    // Learner list omits draft AND never leaks isCorrect
    const learnerList = await request(app)
      .get('/api/resources')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(learnerList.status).toBe(200);
    expect(learnerList.body.some((r: any) => r.id === draftId)).toBe(false);
    expect(learnerList.body.some((r: any) => r.id === pubId)).toBe(true);
    expect(containsKeyDeep(learnerList.body, ['isCorrect', 'answerKey'])).toBeNull();

    // Learner single resource GET omits isCorrect
    const learnerSingle = await request(app)
      .get(`/api/resources/${pubId}`)
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(learnerSingle.status).toBe(200);
    expect(containsKeyDeep(learnerSingle.body, ['isCorrect', 'answerKey', 'matchTarget', 'category', 'rubric', 'explanation'])).toBeNull();
  });

  it('strips secret keys for short_text, reorder, matching, and categorize questions', async () => {
    const { token: trainerToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const created = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${trainerToken}`)
      .send({
        title: 'Multi-Type Security Leak Check',
        type: 'quiz',
        status: 'published',
        questions: [
          {
            id: 'q_st',
            type: 'short_text',
            prompt: 'Name the protocol',
            points: 100,
            timeLimitSeconds: 30,
            options: [{ id: 'st1', text: 'SecretPhrase123', isCorrect: true }],
          },
          {
            id: 'q_reord',
            type: 'reorder',
            prompt: 'Order the steps',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'r1', text: 'First Step' },
              { id: 'r2', text: 'Second Step' },
              { id: 'r3', text: 'Third Step' },
            ],
          },
          {
            id: 'q_match',
            type: 'matching',
            prompt: 'Match terms',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'm1', text: 'TLS', matchTarget: 'Transport Encryption' },
              { id: 'm2', text: 'RBAC', matchTarget: 'Access Policy' },
            ],
          },
          {
            id: 'q_cat',
            type: 'categorize',
            prompt: 'Categorize risks',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'c1', text: 'Phishing', category: 'Human' },
              { id: 'c2', text: 'SQLi', category: 'Code' },
            ],
          },
        ],
      });
    expect(created.status).toBe(201);

    const learnerView = await request(app)
      .get(`/api/resources/${created.body.id}`)
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(learnerView.status).toBe(200);

    expect(
      containsKeyDeep(learnerView.body, ['isCorrect', 'answerKey', 'matchTarget', 'category', 'rubric', 'explanation'])
    ).toBeNull();

    const qs = learnerView.body.questions;
    // short_text: never sends accepted answers
    expect(qs[0].options).toEqual([]);
    // reorder: canonical order [r1, r2, r3] is scrambled
    expect(qs[1].options.map((o: any) => o.id)).not.toEqual(['r1', 'r2', 'r3']);
    // matching: detached matchTargets without per-option correlation
    expect(qs[2].matchTargets).toHaveLength(2);
    expect(qs[2].options[0].matchTarget).toBeUndefined();
    // categorize: detached categories without per-option correlation
    expect(qs[3].categories).toEqual(['Code', 'Human']);
    expect(qs[3].options[0].category).toBeUndefined();
  });

  it('rejects unsafe javascript: media URLs and clamps extreme question point values', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

    const xssRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'XSS Probe Quiz',
        type: 'quiz',
        coverImage: 'javascript:alert(1)',
        questions: [],
      });
    expect(xssRes.status).toBe(400);

    const clampRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Bounded Points Check',
        type: 'quiz',
        questions: [
          {
            id: 'q_clamp_1',
            type: 'true_false',
            prompt: 'Extreme points should clamp safely.',
            points: 999999,
            timeLimitSeconds: 9000,
            options: [
              { id: 'c1', text: 'True', isCorrect: true },
              { id: 'c2', text: 'False', isCorrect: false },
            ],
          },
        ],
      });
    expect(clampRes.status).toBe(201);
    expect(clampRes.body.questions[0].points).toBe(10000);
    expect(clampRes.body.questions[0].timeLimitSeconds).toBe(3600);
  });
});

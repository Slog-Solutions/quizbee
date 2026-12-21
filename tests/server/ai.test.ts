import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import {
  startTestDb,
  resetTestDb,
  stopTestDb,
  buildTestApp,
  loginAgent,
} from './helpers';

describe('AI Content Generation & Workflow Automation', () => {
  const app = buildTestApp();
  const prevGeminiKey = process.env.GEMINI_API_KEY;
  const prevOpenaiKey = process.env.OPENAI_API_KEY;

  beforeAll(async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    await startTestDb();
  });

  beforeEach(async () => {
    await resetTestDb();
  });

  afterAll(async () => {
    if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
    else delete process.env.GEMINI_API_KEY;
    if (prevOpenaiKey !== undefined) process.env.OPENAI_API_KEY = prevOpenaiKey;
    else delete process.env.OPENAI_API_KEY;
    await stopTestDb();
  });

  it('reports AI status cleanly and enforces ai.generate RBAC on generation routes', async () => {
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

    const statusRes = await request(app)
      .get('/api/ai/status')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.provider).toBeTruthy();

    const blockedRes = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ topic: 'Photosynthesis', questionCount: 3 });
    expect(blockedRes.status).toBe(403);
  });

  it('generates grounded questions from study text and automates saving + class assignment', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');

    const notes =
      'Chloroplasts convert light energy into chemical sugars during photosynthesis. ' +
      'Stomata are microscopic leaf pores that regulate gas exchange and water vapor release. ' +
      'ATP synthase produces ATP using a proton electrochemical gradient across the thylakoid membrane.';

    const autoRes = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        topic: 'Plant Photosynthesis',
        sourceType: 'pasted',
        content: notes,
        questionCount: 4,
        activityType: 'quiz',
        questionTypes: ['multiple_choice', 'true_false', 'short_text'],
        autoSave: true,
        status: 'published',
        classId: 'cls_bio_101',
      });

    expect(autoRes.status).toBe(200);
    expect(autoRes.body.success).toBe(true);
    expect(autoRes.body.resource.questions.length).toBe(4);
    expect(autoRes.body.savedResource).toBeTruthy();
    expect(autoRes.body.savedResource.status).toBe('published');
    expect(autoRes.body.assignedCount).toBe(2);

    // Revoking content.create must block autoSave creation via AI
    const revokeRes = await request(app)
      .patch('/api/admin/users/usr_teacher_1/authorization')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ teacherRights: { canCreateQuizzes: false } });
    expect(revokeRes.status).toBe(200);

    const blockedAutoSave = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        topic: 'Unauthorized Quiz',
        questionCount: 3,
        autoSave: true,
      });
    expect(blockedAutoSave.status).toBe(403);
  });

  it('regenerates single questions, builds full multi-module courses, and analyzes session reports', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');

    const regenRes = await request(app)
      .post('/api/ai/regenerate-question')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        topic: 'Binary Search Trees',
        questionType: 'multiple_choice',
        existingQuestion: { prompt: 'Old prompt' },
      });
    expect(regenRes.status).toBe(200);
    expect(regenRes.body.question.prompt).toBeTruthy();
    expect(regenRes.body.question.prompt).not.toBe('Old prompt');

    const courseRes = await request(app)
      .post('/api/ai/automate-course')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        topic: 'Cellular Respiration Mastery',
        moduleCount: 3,
        difficulty: 'intermediate',
        classId: 'cls_bio_101',
      });
    expect(courseRes.status).toBe(201);
    expect(courseRes.body.course.modules.length).toBe(3);
    expect(courseRes.body.createdResources.length).toBe(3);

    const reportsRes = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.length).toBeGreaterThan(0);

    const analysisRes = await request(app)
      .post(`/api/ai/analyze-report/${reportsRes.body[0].id}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({});
    expect(analysisRes.status).toBe(200);
    expect(analysisRes.body.analysis.summary).toBeTruthy();
    expect(Array.isArray(analysisRes.body.analysis.focusAreas)).toBe(true);
    expect(analysisRes.body.analysis.remedialDraft.questions.length).toBeGreaterThanOrEqual(3);
  });

  it('fails over cleanly to fallback Gemini model on 503 and strips markdown fences', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    process.env.GEMINI_API_KEY = 'test_gemini_key_12345';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { code: 503, message: 'High demand' } }), { status: 503 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    { thought: true, text: 'reasoning...' },
                    {
                      text: '```json\n{"title":"Atomic Theory","description":"Intro","questions":[{"type":"multiple_choice","prompt":"Charge of a proton?","options":[{"text":"Positive","isCorrect":true},{"text":"Negative","isCorrect":false}],"explanation":"Protons carry +1 charge."}]}\n```',
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    try {
      const res = await request(app)
        .post('/api/ai/generate')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({ topic: 'Atomic Theory', questionCount: 1 });
      expect(res.status).toBe(200);
      expect(res.body.provider).toBe('gemini');
      expect(res.body.resource.title).toBe('Atomic Theory');
      expect(res.body.resource.questions[0].prompt).toBe('Charge of a proton?');
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    } finally {
      delete process.env.GEMINI_API_KEY;
      fetchSpy.mockRestore();
    }
  });

  it('provides Admin campus AI insights and Learner AI Study Coach without breaking RBAC', async () => {
    const { token: adminToken } = await loginAgent(app, 'admin@quizbee.com', 'Admin@123');
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      // Teacher cannot call admin-only /api/ai/analyze-campus
      const deniedCampus = await request(app)
        .post('/api/ai/analyze-campus')
        .set('Authorization', `Bearer ${teacherToken}`)
        .send({});
      expect(deniedCampus.status).toBe(403);

      const campusRes = await request(app)
        .post('/api/ai/analyze-campus')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          kpis: { totalTeachers: 2, pendingTeachers: 1, totalLearners: 12, totalClasses: 2, assignmentCompletionRate: 72, averageScorePercent: 81 },
          classProgress: [{ name: 'BIO 101', averageScore: 68, completionRate: 70 }],
          courseProgress: [],
        });
      expect(campusRes.status).toBe(200);
      expect(campusRes.body.analysis.summary).toBeTruthy();
      expect(campusRes.body.analysis.priorities.length).toBeGreaterThan(0);

      // Learner can call /api/ai/study-coach across all 3 coaching modes
      for (const payload of [
        { mode: 'study_plan', topic: 'Cellular Respiration' },
        { mode: 'explain_mistake', topic: 'Mitosis', questionPrompt: 'When do sister chromatids separate?', explanation: 'During anaphase.' },
        { mode: 'flashcard_mnemonic', topic: 'Genetics', front: 'Mitochondria', back: 'Generates cellular ATP' },
      ]) {
        const coachRes = await request(app)
          .post('/api/ai/study-coach')
          .set('Authorization', `Bearer ${learnerToken}`)
          .send(payload);
        expect(coachRes.status).toBe(200);
        expect(coachRes.body.coach.headline).toBeTruthy();
        expect(coachRes.body.coach.guidance).toBeTruthy();
        expect(coachRes.body.coach.steps.length).toBeGreaterThanOrEqual(3);
      }
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});

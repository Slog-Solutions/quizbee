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
import {
  QUESTION_TYPES,
  getDefaultQuestionPayload,
  validateQuestionPayload,
  type QuestionType,
} from '../../shared/questionTypes.ts';
import { gradeQuestionResponse } from '../../server/grading/index.js';
import { toPublicQuestion, toPublicResource } from '../../server/serializers/resource.js';
import { Resource } from '../../server/models/Resource.js';
import { AccommodationProfile } from '../../server/models/AccommodationProfile.js';
import { User } from '../../server/models/User.js';

describe('Phase 3: Question-Type Registry, Grading, Answer-Key Stripping, Accommodations, Collections & Uploads', () => {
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

  // 1. Table-driven grade() tests across ALL 21 types
  const gradingCases: Array<{
    type: QuestionType;
    question: any;
    correctSubmission: any;
    wrongSubmission: any;
    expectedCorrect: boolean;
    expectedManual?: boolean;
    expectedMinCredit?: number;
  }> = [
    {
      type: 'multiple_choice',
      question: {
        id: 'q1',
        type: 'multiple_choice',
        points: 100,
        options: [
          { id: 'a', text: 'Right' },
          { id: 'b', text: 'Wrong' },
        ],
        answerKey: { correctOptionIds: ['a'] },
      },
      correctSubmission: { selectedOptionIds: ['a'] },
      wrongSubmission: { selectedOptionIds: ['b'] },
      expectedCorrect: true,
    },
    {
      type: 'multiple_select',
      question: {
        id: 'q2',
        type: 'multiple_select',
        points: 100,
        options: [
          { id: 'a', text: '1' },
          { id: 'b', text: '2' },
          { id: 'c', text: '3' },
        ],
        answerKey: { correctOptionIds: ['a', 'b'] },
      },
      correctSubmission: { selectedOptionIds: ['a', 'b'] },
      wrongSubmission: { selectedOptionIds: ['c'] },
      expectedCorrect: true,
    },
    {
      type: 'true_false',
      question: {
        id: 'q3',
        type: 'true_false',
        points: 100,
        options: [
          { id: 't', text: 'True' },
          { id: 'f', text: 'False' },
        ],
        answerKey: { correctOptionIds: ['t'] },
      },
      correctSubmission: { selectedOptionIds: ['t'] },
      wrongSubmission: { selectedOptionIds: ['f'] },
      expectedCorrect: true,
    },
    {
      type: 'short_text',
      question: {
        id: 'q4',
        type: 'short_text',
        points: 100,
        answerKey: { acceptedAnswers: ['Mitosis', 'Cell Division'], caseSensitive: false },
      },
      correctSubmission: { textAnswer: '  mitosis ' },
      wrongSubmission: { textAnswer: 'Osmosis' },
      expectedCorrect: true,
    },
    {
      type: 'poll',
      question: { id: 'q5', type: 'poll', points: 0, options: [{ id: 'p1', text: 'Yes' }] },
      correctSubmission: { selectedOptionIds: ['p1'] },
      wrongSubmission: { selectedOptionIds: ['p1'] },
      expectedCorrect: true,
    },
    {
      type: 'word_cloud',
      question: { id: 'q6', type: 'word_cloud', points: 0 },
      correctSubmission: { textAnswer: 'curiosity' },
      wrongSubmission: { textAnswer: 'energy' },
      expectedCorrect: true,
    },
    {
      type: 'reorder',
      question: {
        id: 'q7',
        type: 'reorder',
        points: 100,
        options: [
          { id: 's1', text: 'First' },
          { id: 's2', text: 'Second' },
          { id: 's3', text: 'Third' },
        ],
        answerKey: { orderedIds: ['s1', 's2', 's3'] },
      },
      correctSubmission: { orderedIds: ['s1', 's2', 's3'] },
      wrongSubmission: { orderedIds: ['s2', 's3', 's1'] },
      expectedCorrect: true,
    },
    {
      type: 'matching',
      question: {
        id: 'q8',
        type: 'matching',
        points: 100,
        options: [
          { id: 'm1', text: 'DNA' },
          { id: 'm2', text: 'RNA' },
        ],
        answerKey: { pairs: { m1: 'Deoxyribonucleic', m2: 'Ribonucleic' } },
      },
      correctSubmission: { matchingPairs: { m1: 'deoxyribonucleic', m2: 'Ribonucleic' } },
      wrongSubmission: { matchingPairs: { m1: 'Wrong', m2: 'Wrong' } },
      expectedCorrect: true,
    },
    {
      type: 'categorize',
      question: {
        id: 'q9',
        type: 'categorize',
        points: 100,
        options: [
          { id: 'c1', text: 'Whale' },
          { id: 'c2', text: 'Eagle' },
        ],
        answerKey: { assignments: { c1: 'Mammal', c2: 'Bird' } },
      },
      correctSubmission: { categoryAssignments: { c1: 'Mammal', c2: 'bird' } },
      wrongSubmission: { categoryAssignments: { c1: 'Bird', c2: 'Mammal' } },
      expectedCorrect: true,
    },
    {
      type: 'slide',
      question: { id: 'q10', type: 'slide', points: 0, slideContent: 'Slide deck notes' },
      correctSubmission: { textAnswer: 'ok' },
      wrongSubmission: {},
      expectedCorrect: true,
    },
    {
      type: 'fill_blank',
      question: {
        id: 'q11',
        type: 'fill_blank',
        points: 100,
        config: { template: '[[blank]] pumps [[blank]]', caseSensitive: false },
        answerKey: { acceptedPerBlank: [['Heart'], ['blood', 'oxygenated blood']] },
      },
      correctSubmission: { blanks: ['heart', 'BLOOD'] },
      wrongSubmission: { blanks: ['lungs', 'water'] },
      expectedCorrect: true,
    },
    {
      type: 'dropdown',
      question: {
        id: 'q12',
        type: 'dropdown',
        points: 100,
        config: {
          slots: [
            {
              id: 's1',
              options: [
                { id: 'o1', text: 'chloroplast' },
                { id: 'o2', text: 'nucleus' },
              ],
            },
          ],
        },
        answerKey: { correctBySlot: { s1: 'o1' } },
      },
      correctSubmission: { dropdowns: { s1: 'o1' } },
      wrongSubmission: { dropdowns: { s1: 'o2' } },
      expectedCorrect: true,
    },
    {
      type: 'math_response',
      question: {
        id: 'q13',
        type: 'math_response',
        points: 100,
        answerKey: { acceptedExpressions: ['2x + 4', '1/2'], tolerance: 0.001 },
      },
      correctSubmission: { mathExpression: '2(x+2)' },
      wrongSubmission: { mathExpression: '3x + 5' },
      expectedCorrect: true,
    },
    {
      type: 'hotspot',
      question: {
        id: 'q14',
        type: 'hotspot',
        points: 100,
        config: { imageUrl: '/test.png' },
        answerKey: { targets: [{ shape: 'circle', x: 0.5, y: 0.5, radius: 0.15 }] },
      },
      correctSubmission: { point: { x: 0.55, y: 0.48 } },
      wrongSubmission: { point: { x: 0.1, y: 0.1 } },
      expectedCorrect: true,
    },
    {
      type: 'labeling',
      question: {
        id: 'q15',
        type: 'labeling',
        points: 100,
        config: { pins: [{ id: 'p1', x: 0.2, y: 0.2 }], labelChoices: ['Nucleus', 'Membrane'] },
        answerKey: { pinLabels: { p1: 'Nucleus' } },
      },
      correctSubmission: { labels: { p1: 'nucleus' } },
      wrongSubmission: { labels: { p1: 'Membrane' } },
      expectedCorrect: true,
    },
    {
      type: 'drag_drop',
      question: {
        id: 'q16',
        type: 'drag_drop',
        points: 100,
        config: { tokens: [{ id: 't1', text: 'Algae' }], zones: [{ id: 'z1', label: 'Producer' }, { id: 'z2', label: 'Decomposer' }] },
        answerKey: { placements: { t1: 'z1' } },
      },
      correctSubmission: { placements: { t1: 'z1' } },
      wrongSubmission: { placements: { t1: 'z2' } },
      expectedCorrect: true,
    },
    {
      type: 'graphing',
      question: {
        id: 'q17',
        type: 'graphing',
        points: 100,
        config: { minX: -5, maxX: 5, minY: -5, maxY: 5, mode: 'points' },
        answerKey: { expectedPoints: [{ x: 2, y: 3 }, { x: -1, y: 1 }], tolerance: 0.25 },
      },
      correctSubmission: { points: [{ x: -1, y: 1 }, { x: 2, y: 3 }] },
      wrongSubmission: { points: [{ x: 0, y: 0 }] },
      expectedCorrect: true,
    },
    {
      type: 'open_ended',
      question: { id: 'q18', type: 'open_ended', points: 100, rubric: 'Clear reasoning' },
      correctSubmission: { textAnswer: 'Because homeostasis stabilizes internal gradients.' },
      wrongSubmission: { textAnswer: 'Incomplete' },
      expectedCorrect: false,
      expectedManual: true,
    },
    {
      type: 'draw',
      question: { id: 'q19', type: 'draw', points: 100 },
      correctSubmission: { drawingData: 'data:image/png;base64,abc' },
      wrongSubmission: { drawingData: 'data:image/png;base64,abc' },
      expectedCorrect: false,
      expectedManual: true,
    },
    {
      type: 'audio_response',
      question: { id: 'q20', type: 'audio_response', points: 100 },
      correctSubmission: { audioUrl: '/api/uploads/voice.webm' },
      wrongSubmission: { audioUrl: '' },
      expectedCorrect: false,
      expectedManual: true,
    },
    {
      type: 'video_response',
      question: { id: 'q21', type: 'video_response', points: 100 },
      correctSubmission: { videoUrl: '/api/uploads/lab.mp4' },
      wrongSubmission: { videoUrl: '' },
      expectedCorrect: false,
      expectedManual: true,
    },
  ];

  it.each(gradingCases)(
    'grades $type accurately (exact, negative, manual/ungraded flags)',
    ({ type, question, correctSubmission, wrongSubmission, expectedCorrect, expectedManual }) => {
      const validation = validateQuestionPayload(question);
      expect(validation.valid).toBe(true);

      const good = gradeQuestionResponse(question, correctSubmission, { timeSpentSeconds: 30 });
      expect(good.correct).toBe(expectedCorrect);
      if (expectedManual) {
        expect(good.needsManualGrading).toBe(true);
        expect(good.credit).toBe(0);
      } else {
        expect(good.credit).toBe(1);
      }

      if (type !== 'poll' && type !== 'word_cloud' && type !== 'slide' && !expectedManual) {
        const bad = gradeQuestionResponse(question, wrongSubmission, { timeSpentSeconds: 30 });
        expect(bad.correct).toBe(false);
        expect(bad.credit).toBe(0);
      }
    }
  );

  it('never leaks answerKey, isCorrect, matchTarget, category, rubric, or explanation in public projection across all 21 types', () => {
    for (const qType of QUESTION_TYPES) {
      const sample = getDefaultQuestionPayload(qType, `prop_${qType}`);
      // Inject legacy fields as well to verify stripping on legacy records
      const contaminated = {
        ...sample,
        explanation: 'Secret teaching explanation',
        rubric: 'Secret grading rubric',
        options: (sample.options || []).map((o, idx) => ({
          ...o,
          isCorrect: idx === 0,
          matchTarget: 'SecretMatchTarget',
          category: 'SecretCategory',
        })),
      };

      const pub = toPublicQuestion(contaminated, { includeAnswerKey: false });
      const leak = containsKeyDeep(pub, [
        'answerKey',
        'isCorrect',
        'matchTarget',
        'category',
        'rubric',
        'explanation',
      ]);
      expect(leak).toBeNull();
    }
  });

  it('applies reducedOptions and extraTimeMultiplier accommodations on the server without dropping right choices', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: studentToken, res: stuLogin } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    await AccommodationProfile.findOneAndUpdate(
      { userId: stuLogin.body.user.id },
      { $set: { reducedOptions: true, extraTimeMultiplier: 2 } },
      { upsert: true }
    );

    const mcqRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Accommodation Check Quiz',
        type: 'quiz',
        status: 'published',
        visibility: 'org',
        questions: [
          {
            id: 'q_acc_1',
            type: 'multiple_choice',
            prompt: 'Which choice is right?',
            points: 100,
            timeLimitSeconds: 30,
            options: [
              { id: 'a', text: 'Correct', isCorrect: true },
              { id: 'b', text: 'Wrong 1', isCorrect: false },
              { id: 'c', text: 'Wrong 2', isCorrect: false },
              { id: 'd', text: 'Wrong 3', isCorrect: false },
            ],
          },
        ],
      });
    expect(mcqRes.status).toBe(201);

    // Student sees reduced options (3 instead of 4) and still retains correct option 'a' (never exposed as isCorrect)
    const stuGet = await request(app)
      .get(`/api/resources/${mcqRes.body.id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(stuGet.status).toBe(200);
    expect(stuGet.body.questions[0].options).toHaveLength(3);
    expect(stuGet.body.questions[0].options.some((o: any) => o.id === 'a')).toBe(true);
    expect(containsKeyDeep(stuGet.body, ['isCorrect', 'answerKey'])).toBeNull();

    // Extra time multiplier doubles time threshold to 60s -> answering at 30s still earns speed bonus (>100 pts)
    const selfPlay = await request(app)
      .post('/api/sessions/self-play')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ resourceId: mcqRes.body.id });
    expect(selfPlay.status).toBe(201);
    const ans = await request(app)
      .post(`/api/sessions/${selfPlay.body.session.joinCode}/answer`)
      .set('x-player-token', selfPlay.body.playerToken)
      .send({ questionId: 'q_acc_1', selectedOptionIds: ['a'], timeSpentSeconds: 30 });
    expect(ans.status).toBe(200);
    expect(ans.body.recorded).toBe(true);
    expect(ans.body.isCorrect).toBeUndefined();

    const completed = await request(app)
      .post(`/api/sessions/${selfPlay.body.session.joinCode}/complete-self`)
      .set('x-player-token', selfPlay.body.playerToken)
      .send({});
    expect(completed.status).toBe(200);
    const p = completed.body.session.participants[selfPlay.body.participantId];
    expect(p.answers.q_acc_1.isCorrect).toBe(true);
    expect(p.score).toBeGreaterThan(100);
  });

  it('persists a 20+ question-type quiz, migrates legacy options[].isCorrect to answerKey in MongoDB, and supports Collections & Uploads', async () => {
    const { token: teacherToken } = await loginAgent(app, 'teacher@quizbee.com', 'Teacher@123');
    const { token: outsiderToken } = await loginAgent(app, 'teacher2@quizbee.com', 'Teacher@123');
    await User.create({
      id: 'usr_ext_teacher',
      name: 'External Teacher',
      email: 'ext@othercampus.edu',
      password: 'Password@123',
      role: 'teacher',
      approvalStatus: 'active',
      orgId: 'org_external',
      organizationId: 'org_external',
      organizationName: 'Other Campus',
    });
    const { token: extTenantToken } = await loginAgent(app, 'ext@othercampus.edu', 'Password@123');

    const allQuestions = QUESTION_TYPES.map((t, idx) => {
      const q = getDefaultQuestionPayload(t, `q_all_${idx}`);
      if (t === 'multiple_choice') {
        // Test legacy format migration on write
        return {
          ...q,
          answerKey: undefined,
          options: [
            { id: 'leg_1', text: 'Legacy Correct', isCorrect: true },
            { id: 'leg_2', text: 'Legacy Distractor', isCorrect: false },
          ],
        };
      }
      return q;
    });

    const createRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Comprehensive 21-Type Assessment',
        type: 'worksheet',
        visibility: 'private',
        subjects: ['Biology', 'Algebra'],
        grades: ['9', '10'],
        standards: ['NGSS.HS-LS1-3'],
        flashcards: [{ id: 'fc1', front: 'Osmosis', back: 'Passive water diffusion' }],
        passages: [{ id: 'p1', title: 'Cell Passage', content: 'Cells regulate solute potential.' }],
        questions: allQuestions,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.questions).toHaveLength(QUESTION_TYPES.length);

    // Reload from API -> all 21 types survive intact
    const reloadRes = await request(app)
      .get(`/api/resources/${createRes.body.id}`)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(reloadRes.status).toBe(200);
    expect(reloadRes.body.type).toBe('worksheet');
    expect(reloadRes.body.questions.map((q: any) => q.type)).toEqual([...QUESTION_TYPES]);

    // Check MongoDB directly: legacy options[].isCorrect was migrated to canonical answerKey
    const storedDoc = await Resource.findOne({ id: createRes.body.id }).lean();
    const storedMcq: any = storedDoc?.questions?.[0];
    expect(storedMcq.answerKey?.correctOptionIds).toEqual(['leg_1']);
    expect(storedMcq.options[0].isCorrect).toBeUndefined();

    // Collections CRUD + tenant scoping
    const colCreate = await request(app)
      .post('/api/collections')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Biology Unit 2 Bundle',
        visibility: 'private',
        resourceIds: [createRes.body.id],
      });
    expect(colCreate.status).toBe(201);

    const outsiderRead = await request(app)
      .get(`/api/collections/${colCreate.body.id}`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderRead.status).toBe(403);

    // Media upload endpoint: valid image bytes -> derives extension from verified MIME, requires auth on GET
    const { token: studentToken, res: stuLogin } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const uploadRes = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${teacherToken}`)
      .attach('file', Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), {
        filename: 'evil.html',
        contentType: 'image/png',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.url).toMatch(/^\/api\/uploads\/upl_[a-z0-9_-]+\.png$/i);

    // Unauthenticated GET is refused (401)
    const anonFetch = await request(app).get(uploadRes.body.url);
    expect(anonFetch.status).toBe(401);

    // Authenticated same-school teacher reads cleanly with explicit Content-Type and nosniff
    const authFetch = await request(app)
      .get(uploadRes.body.url)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(authFetch.status).toBe(200);
    expect(authFetch.headers['content-type']).toMatch(/^image\/png/);
    expect(authFetch.headers['x-content-type-options']).toBe('nosniff');

    // Cross-tenant teacher is blocked from reading another institution's upload (403)
    const crossTenantFetch = await request(app)
      .get(uploadRes.body.url)
      .set('Authorization', `Bearer ${extTenantToken}`);
    expect(crossTenantFetch.status).toBe(403);

    // Stored XSS test: .html or <script> payload spoofed as image/png is rejected (400)
    const xssUpload = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${teacherToken}`)
      .attach('file', Buffer.from('<html><script>alert(localStorage.getItem("token"))</script></html>'), {
        filename: 'xss.html',
        contentType: 'image/png',
      });
    expect(xssUpload.status).toBe(400);

    // Non-media PDF is served strictly as Content-Disposition: attachment
    const pdfUpload = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${teacherToken}`)
      .attach('file', Buffer.from('%PDF-1.4\n%test'), {
        filename: 'handout.pdf',
        contentType: 'application/pdf',
      });
    expect(pdfUpload.status).toBe(201);
    const pdfGet = await request(app)
      .get(pdfUpload.body.url)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(pdfGet.status).toBe(200);
    expect(pdfGet.headers['content-disposition']).toMatch(/^attachment;/);

    // Student submission upload: blocked to unrelated student, accessible to owner, revoked after user deletion
    const stuUpload = await request(app)
      .post('/api/uploads')
      .set('Authorization', `Bearer ${studentToken}`)
      .attach('file', Buffer.from('89504e470d0a1a0a', 'hex'), {
        filename: 'sketch.png',
        contentType: 'image/png',
      });
    expect(stuUpload.status).toBe(201);
    const selfStudentReg = await request(app).post('/api/auth/register').send({
      name: 'Other Stu',
      email: 'other.stu@ext.edu',
      password: 'Password@123',
      role: 'learner',
    });
    expect(
      (
        await request(app)
          .get(stuUpload.body.url)
          .set('Authorization', `Bearer ${selfStudentReg.body.token}`)
      ).status
    ).toBe(403);

    await User.deleteOne({ id: stuLogin.body.user.id });
    expect(
      (
        await request(app)
          .get(stuUpload.body.url)
          .set('Authorization', `Bearer ${teacherToken}`)
      ).status
    ).toBe(404);

    // Path traversal blocked
    const traversal = await request(app)
      .get('/api/uploads/..%2F..%2Fpackage.json')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect([400, 404]).toContain(traversal.status);

    // Deeply nested / oversized math expression fails gracefully without crashing
    const deepExpr = '('.repeat(60) + '1+1' + ')'.repeat(60);
    const deepMathGrade = gradeQuestionResponse(
      {
        id: 'q_deep',
        type: 'math_response',
        points: 100,
        answerKey: { acceptedExpressions: ['2'] },
      },
      { mathExpression: deepExpr }
    );
    expect(deepMathGrade.correct).toBe(false);
    expect(deepMathGrade.credit).toBe(0);
  });
});

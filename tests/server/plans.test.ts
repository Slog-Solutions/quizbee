import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../server/app.js';
import { Organization } from '../../server/models/Organization.js';
import { startTestDb, stopTestDb, resetTestDb, loginAgent } from './helpers.js';

const app = createApp();

async function completeSandboxRazorpay(
  token: string,
  planId: 'basic' | 'standard' | 'pro',
  organizationName?: string
) {
  const orderRes = await request(app)
    .post('/api/plans/razorpay/order')
    .set('Authorization', `Bearer ${token}`)
    .send({ planId });
  expect(orderRes.status).toBe(200);
  expect(orderRes.body.orderId).toBeTruthy();

  const payRes = await request(app)
    .post('/api/plans/razorpay/sandbox-complete')
    .set('Authorization', `Bearer ${token}`)
    .send({ orderId: orderRes.body.orderId });
  expect(payRes.status).toBe(200);

  const verifyRes = await request(app)
    .post('/api/plans/razorpay/verify')
    .set('Authorization', `Bearer ${token}`)
    .send({
      razorpay_order_id: payRes.body.razorpay_order_id,
      razorpay_payment_id: payRes.body.razorpay_payment_id,
      razorpay_signature: payRes.body.razorpay_signature,
      paymentMethod: 'Razorpay • UPI / QR',
      organizationName,
    });

  return { orderRes, payRes, verifyRes };
}

describe('Free Starter Pack (₹0), Razorpay Checkout & INR Plans (₹999 / ₹2,499 / ₹4,999)', () => {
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

  it('serves Free Starter (₹0) + Basic/Standard/Pro INR plans cleanly on GET /api/plans', async () => {
    const res = await request(app).get('/api/plans');
    expect(res.status).toBe(200);
    expect(res.body.currency).toBe('INR');
    expect(res.body.plans.map((p: any) => [p.id, p.priceInr, p.limits.quizzes])).toEqual([
      ['free', 0, 5],
      ['basic', 999, 35],
      ['standard', 2499, 120],
      ['pro', 4999, 500],
    ]);
  });

  it('registers cleanly without billing on signup, activates Free Starter once, locks at 5/5, enforces Razorpay HMAC verify & upgrades cleanly', async () => {
    // 1. Teacher registers cleanly without planId/payment on signup
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Anita Sharma',
      email: 'anita@brightcoaching.in',
      password: 'Password@123',
      role: 'teacher',
    });
    expect(regRes.status).toBe(201);
    let token = regRes.body.token as string;
    expect(regRes.body.user.approvalStatus).toBe('pending');
    expect(regRes.body.user.hasUsedFreePlan).toBe(false);
    expect(regRes.body.permissions).not.toContain('content.create');

    // 2. Post-signup activation: claim one-time Free Starter Pack (₹0)
    const freeRes = await request(app)
      .post('/api/plans/activate-free')
      .set('Authorization', `Bearer ${token}`)
      .send({ organizationName: 'Bright Coaching Institute' });
    expect(freeRes.status).toBe(200);
    expect(freeRes.body.success).toBe(true);
    expect(freeRes.body.subscription.planId).toBe('free');
    expect(freeRes.body.subscription.priceInr).toBe(0);
    expect(freeRes.body.subscription.limits).toEqual({
      quizzes: 5,
      classes: 2,
      courses: 1,
      sessions: 5,
      assignments: 8,
    });
    expect(freeRes.body.user.approvalStatus).toBe('active');
    expect(freeRes.body.user.hasUsedFreePlan).toBe(true);
    token = freeRes.body.token;
    const orgId = freeRes.body.user.orgId as string;

    // Single-claim enforcement: cannot activate Free Starter twice
    const doubleFree = await request(app)
      .post('/api/plans/activate-free')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(doubleFree.status).toBe(403);

    // Free Starter allows starter quiz/AI, class, course & assignment within small caps
    const aiGenRes = await request(app)
      .post('/api/ai/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({
        topic: 'Kinematics Equations',
        sourceType: 'prompt',
        questionCount: 3,
        activityType: 'quiz',
      });
    expect(aiGenRes.status).toBe(200);
    expect(aiGenRes.body.aiDraftReceipt).toBeTruthy();

    const saveAiRes = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: aiGenRes.body.resource.title,
        type: 'quiz',
        status: 'published',
        questions: aiGenRes.body.resource.questions,
        aiDraftReceipt: aiGenRes.body.aiDraftReceipt,
      });
    expect(saveAiRes.status).toBe(201);

    const clsRes = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Physics Batch A', subject: 'Physics' });
    expect(clsRes.status).toBe(201);

    const starterCourseRes = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Starter Physics Track', status: 'published', modules: [] });
    expect(starterCourseRes.status).toBe(201);

    // Pro AI Full-Course Builder is locked on Free & Basic
    const deniedAiCourse = await request(app)
      .post('/api/ai/automate-course')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: 'Physics Basics' });
    expect(deniedAiCourse.status).toBe(403);

    // Exhaust Free Starter Pack (5/5 quizzes) -> locks all authoring functionality
    await Organization.updateOne({ id: orgId }, { $set: { 'subscription.usage.quizzes': 4 } });

    const final5thQuiz = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '5th Free Quiz', type: 'quiz', status: 'published', questions: [] });
    expect(final5thQuiz.status).toBe(201);

    const after5th = await Organization.findOne({ id: orgId }).lean();
    expect(after5th?.subscription?.usage?.quizzes).toBe(5);
    expect(after5th?.subscription?.status).toBe('exhausted');

    const meExhausted = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meExhausted.status).toBe(200);
    expect(meExhausted.body.subscription.status).toBe('exhausted');
    expect(meExhausted.body.permissions).not.toContain('content.create');
    expect(meExhausted.body.permissions).not.toContain('ai.generate');
    expect(meExhausted.body.permissions).not.toContain('session.host');

    const blocked6th = await request(app)
      .post('/api/resources')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Blocked 6th Quiz', type: 'quiz', questions: [] });
    expect([402, 403]).toContain(blocked6th.status);

    const blockedClass = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Blocked Class' });
    expect([402, 403]).toContain(blockedClass.status);

    // Direct /api/plans/purchase cannot bypass Razorpay for paid plans
    const directBypass = await request(app)
      .post('/api/plans/purchase')
      .set('Authorization', `Bearer ${token}`)
      .send({ planId: 'basic' });
    expect(directBypass.status).toBe(402);

    // Reject forged Razorpay signature (400)
    const badOrder = await request(app)
      .post('/api/plans/razorpay/order')
      .set('Authorization', `Bearer ${token}`)
      .send({ planId: 'basic' });
    expect(badOrder.status).toBe(200);
    expect(badOrder.body.amountPaise).toBe(99900);

    const badVerify = await request(app)
      .post('/api/plans/razorpay/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: badOrder.body.orderId,
        razorpay_payment_id: 'pay_forged_123',
        razorpay_signature: 'invalid_hmac_signature',
      });
    expect(badVerify.status).toBe(400);

    // Valid Razorpay Basic (₹999) payment unlocks workspace & resets usage
    const basicCheckout = await completeSandboxRazorpay(token, 'basic');
    expect(basicCheckout.verifyRes.status).toBe(200);
    expect(basicCheckout.verifyRes.body.subscription.planId).toBe('basic');
    expect(basicCheckout.verifyRes.body.subscription.priceInr).toBe(999);
    expect(basicCheckout.verifyRes.body.subscription.limits.quizzes).toBe(35);
    expect(basicCheckout.verifyRes.body.subscription.usage.quizzes).toBe(0);
    expect(basicCheckout.verifyRes.body.subscription.status).toBe('active');
    expect(basicCheckout.verifyRes.body.subscription.freePlanClaimed).toBe(true);
    token = basicCheckout.verifyRes.body.token;

    // Replay of already-verified Razorpay payment is rejected (409)
    const replayRes = await request(app)
      .post('/api/plans/razorpay/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpay_order_id: basicCheckout.payRes.body.razorpay_order_id,
        razorpay_payment_id: basicCheckout.payRes.body.razorpay_payment_id,
        razorpay_signature: basicCheckout.payRes.body.razorpay_signature,
      });
    expect(replayRes.status).toBe(409);

    // Basic still blocks Pro AI Full-Course Builder (403)
    const stillLockedProAi = await request(app)
      .post('/api/ai/automate-course')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: 'Quantum Mechanics' });
    expect(stillLockedProAi.status).toBe(403);

    // Upgrading via Razorpay to Pro (₹4,999) unlocks AI Full-Course Builder (201)
    const proCheckout = await completeSandboxRazorpay(token, 'pro');
    expect(proCheckout.verifyRes.status).toBe(200);
    expect(proCheckout.verifyRes.body.subscription.planId).toBe('pro');
    token = proCheckout.verifyRes.body.token;

    const unlockedProAi = await request(app)
      .post('/api/ai/automate-course')
      .set('Authorization', `Bearer ${token}`)
      .send({ topic: 'Electromagnetism', moduleCount: 2 });
    expect(unlockedProAi.status).toBe(201);
  });

  it('allows a freshly signed-up teacher to purchase a paid plan directly via Razorpay without claiming Free first', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Vikram Patel',
      email: 'vikram@stxaviers.edu.in',
      password: 'Password@123',
      role: 'teacher',
    });
    expect(regRes.status).toBe(201);
    const pendingToken = regRes.body.token as string;
    expect(regRes.body.user.approvalStatus).toBe('pending');

    const { verifyRes } = await completeSandboxRazorpay(
      pendingToken,
      'standard',
      'St. Xaviers Coaching'
    );
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.user.approvalStatus).toBe('active');
    expect(verifyRes.body.user.organizationName).toBe('St. Xaviers Coaching');
    expect(verifyRes.body.subscription.planId).toBe('standard');
    expect(verifyRes.body.subscription.limits.quizzes).toBe(120);
    expect(verifyRes.body.permissions).toContain('report.export');
    expect(verifyRes.body.permissions).toContain('content.create');
  });

  it('prevents learner accounts from claiming Free Starter or initiating Razorpay teaching plan orders', async () => {
    const { token: learnerToken } = await loginAgent(app, 'learner@quizbee.com', 'Learner@123');

    const freeBlocked = await request(app)
      .post('/api/plans/activate-free')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({});
    expect(freeBlocked.status).toBe(403);

    const orderBlocked = await request(app)
      .post('/api/plans/razorpay/order')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ planId: 'basic' });
    expect(orderBlocked.status).toBe(403);
  });
});

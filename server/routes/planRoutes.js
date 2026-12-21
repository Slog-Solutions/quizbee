import express from 'express';
import {
  PLAN_CATALOG,
  PLAN_LIST,
  PAID_PLAN_LIST,
  isSubscriptionExhausted,
  isValidPlanId,
} from '../../shared/plans.ts';
import { authenticateToken, generateToken } from '../middleware/auth.js';
import { getUserPermissions } from '../auth/rbac.js';
import { ROLE_PORTAL } from '../../shared/roles.ts';
import { userRepo } from '../repositories/userRepo.js';
import { sanitizeUser } from './authRoutes.js';
import {
  activateFreePlanForUser,
  createRazorpayOrderForPlan,
  ensureOrgSubscription,
  getRazorpayConfig,
  mintSandboxRazorpayPayload,
  verifyRazorpayPaymentAndActivate,
} from '../services/planService.js';

const router = express.Router();

// GET /api/plans (Public catalog including Free Starter + Basic ₹999 / Standard ₹2,499 / Pro ₹4,999)
router.get('/', (_req, res) => {
  const cfg = getRazorpayConfig();
  return res.json({
    currency: 'INR',
    razorpayConfigured: cfg.configured,
    plans: PLAN_LIST,
    paidPlans: PAID_PLAN_LIST,
  });
});

// GET /api/plans/current
router.get('/current', authenticateToken, async (req, res) => {
  const sub = await ensureOrgSubscription(req.scope.orgId);
  const plan = PLAN_CATALOG[sub.planId] || PLAN_CATALOG.pro;
  const cfg = getRazorpayConfig();
  return res.json({
    subscription: sub,
    plan,
    isExhausted: isSubscriptionExhausted(sub),
    hasUsedFreePlan: Boolean(req.user.hasUsedFreePlan || sub.freePlanClaimed),
    razorpayConfigured: cfg.configured,
    remainingQuizzes: Math.max(0, Number(sub.limits?.quizzes || 0) - Number(sub.usage?.quizzes || 0)),
  });
});

// POST /api/plans/activate-free (One-time Free Starter Pack after signup)
router.post('/activate-free', authenticateToken, async (req, res) => {
  const { organizationName } = req.body || {};
  const result = await activateFreePlanForUser({ user: req.user, organizationName });
  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }

  const refreshedUser = await userRepo.findByIdSafe(req.user.id);
  const token = generateToken(refreshedUser || req.user);
  const permissions = getUserPermissions(refreshedUser || req.user, result.subscription);

  return res.json({
    success: true,
    message: 'Free Starter Pack (₹0) activated! You can create up to 5 quizzes, 2 classes, 1 course & 8 assignments.',
    token,
    subscription: result.subscription,
    user: sanitizeUser(refreshedUser || req.user),
    permissions,
    rolePortal: ROLE_PORTAL[(refreshedUser || req.user).role] || '/teacher',
  });
});

// POST /api/plans/razorpay/order (Create Razorpay order for Basic / Standard / Pro)
router.post('/razorpay/order', authenticateToken, async (req, res) => {
  const { planId } = req.body || {};
  const result = await createRazorpayOrderForPlan({
    user: req.user,
    orgId: req.scope.orgId,
    planId,
  });
  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  return res.json({
    success: true,
    ...result.order,
  });
});

// POST /api/plans/razorpay/sandbox-complete (Dev/Test Razorpay Checkout payment helper when live keys aren't set)
router.post('/razorpay/sandbox-complete', authenticateToken, async (req, res) => {
  const { orderId } = req.body || {};
  if (!orderId) return res.status(400).json({ error: 'orderId is required' });
  const result = await mintSandboxRazorpayPayload({ orderId, userId: req.user.id });
  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }
  return res.json({
    success: true,
    razorpay_order_id: result.razorpay_order_id,
    razorpay_payment_id: result.razorpay_payment_id,
    razorpay_signature: result.razorpay_signature,
  });
});

// POST /api/plans/razorpay/verify (Verify Razorpay HMAC-SHA256 signature & activate paid plan)
router.post('/razorpay/verify', authenticateToken, async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod,
    organizationName,
  } = req.body || {};

  const result = await verifyRazorpayPaymentAndActivate({
    user: req.user,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethod: paymentMethod ? String(paymentMethod).slice(0, 60) : 'Razorpay Checkout',
    organizationName,
  });
  if (!result.ok) {
    return res.status(result.status || 400).json({ error: result.error });
  }

  const refreshedUser = await userRepo.findByIdSafe(req.user.id);
  const token = generateToken(refreshedUser || req.user);
  const permissions = getUserPermissions(refreshedUser || req.user, result.subscription);

  return res.json({
    success: true,
    message: `${result.subscription.planName} Plan (₹${result.subscription.priceInr.toLocaleString('en-IN')}) activated via Razorpay.`,
    token,
    subscription: result.subscription,
    user: sanitizeUser(refreshedUser || req.user),
    permissions,
    rolePortal: ROLE_PORTAL[(refreshedUser || req.user).role] || '/teacher',
  });
});

// Legacy POST /api/plans/purchase redirects free -> activateFreePlanForUser and requires Razorpay for paid plans
router.post('/purchase', authenticateToken, async (req, res) => {
  const { planId } = req.body || {};
  if (!isValidPlanId(planId)) {
    return res.status(400).json({ error: 'Invalid planId' });
  }
  if (planId === 'free') {
    const result = await activateFreePlanForUser({ user: req.user });
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    const refreshedUser = await userRepo.findByIdSafe(req.user.id);
    return res.json({
      success: true,
      subscription: result.subscription,
      user: sanitizeUser(refreshedUser || req.user),
      permissions: getUserPermissions(refreshedUser || req.user, result.subscription),
    });
  }
  return res.status(402).json({
    error: 'Paid plans must be completed via Razorpay checkout (/api/plans/razorpay/order & /verify).',
  });
});

export default router;

import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import { Organization } from '../models/Organization.js';
import { PaymentOrder } from '../models/PaymentOrder.js';
import { User } from '../models/User.js';
import { organizationRepo } from '../repositories/organizationRepo.js';
import { auditRepo } from '../repositories/auditRepo.js';
import {
  PLAN_CATALOG,
  createInitialSubscription,
  getPlanDefinition,
  getPlanTeacherRights,
  isPaidPlanId,
  isSubscriptionExhausted,
  isValidPlanId,
} from '../../shared/plans.ts';

const getReceiptSecret = () =>
  process.env.JWT_SECRET || 'quizbee_dev_only_secret_do_not_use_in_prod';

export function getRazorpayConfig() {
  const keyId = String(process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = String(process.env.RAZORPAY_KEY_SECRET || '').trim();
  const configured = Boolean(keyId && keySecret);
  return {
    configured,
    keyId: configured ? keyId : 'rzp_test_quizbee_sandbox',
    keySecret: configured ? keySecret : 'quizbee_rzp_sandbox_secret_2026',
  };
}

export async function ensureOrgSubscription(orgId) {
  if (!orgId) return createInitialSubscription('pro');
  const org = await organizationRepo.findById(orgId);
  if (!org) return createInitialSubscription('pro');
  if (org.subscription?.planId && org.subscription?.limits) {
    return org.subscription;
  }
  const initialized = createInitialSubscription('pro');
  await Organization.updateOne({ id: orgId }, { $set: { subscription: initialized } });
  return initialized;
}

export async function checkSubscriptionActive(orgId, { requiredFeature } = {}) {
  const sub = await ensureOrgSubscription(orgId);
  if (isSubscriptionExhausted(sub)) {
    return {
      ok: false,
      status: 402,
      code: 'PLAN_LIMIT_EXHAUSTED',
      error: `Your ${sub.planName || 'current'} plan limit (${sub.usage?.quizzes ?? 0}/${sub.limits?.quizzes ?? 0} quizzes) is fully consumed. All creation features are locked — please purchase a plan again via Razorpay to continue.`,
      subscription: sub,
    };
  }
  if (requiredFeature && !sub.features?.[requiredFeature]) {
    return {
      ok: false,
      status: 403,
      code: 'PLAN_FEATURE_LOCKED',
      error: `This feature is locked on your ${sub.planName || 'current'} plan (${getPlanDefinition(sub.planId).priceLabel}). Upgrade to unlock this module.`,
      subscription: sub,
    };
  }
  return { ok: true, subscription: sub };
}

export async function checkAndConsumeQuota(orgId, metric, amount = 1, { requiredFeature } = {}) {
  const activeCheck = await checkSubscriptionActive(orgId, { requiredFeature });
  if (!activeCheck.ok) return activeCheck;

  const sub = activeCheck.subscription;
  const safeAmount = Math.max(1, Math.round(Number(amount) || 1));
  const limit = Number(sub.limits?.[metric] ?? 0);
  const used = Number(sub.usage?.[metric] ?? 0);

  if (limit <= 0) {
    return {
      ok: false,
      status: 403,
      code: 'PLAN_FEATURE_LOCKED',
      error: `The ${metric} module is not included in your ${sub.planName} plan. Upgrade your plan to unlock it.`,
      subscription: sub,
    };
  }

  if (used + safeAmount > limit) {
    if (metric === 'quizzes') {
      await Organization.updateOne({ id: orgId }, { $set: { 'subscription.status': 'exhausted' } });
      return {
        ok: false,
        status: 402,
        code: 'PLAN_LIMIT_EXHAUSTED',
        error: `Quiz generation limit (${used}/${limit}) reached on your ${sub.planName} plan. All functionality is locked — please buy a plan again.`,
        subscription: { ...sub, status: 'exhausted' },
      };
    }
    return {
      ok: false,
      status: 402,
      code: 'PLAN_MODULE_LIMIT_REACHED',
      error: `You have reached the ${metric} limit (${used}/${limit}) for your ${sub.planName} plan. Upgrade or renew your plan via Razorpay to add more.`,
      subscription: sub,
    };
  }

  const updatedOrg = await Organization.findOneAndUpdate(
    {
      id: orgId,
      'subscription.status': { $ne: 'exhausted' },
      $expr: {
        $lte: [
          { $add: [`$subscription.usage.${metric}`, safeAmount] },
          `$subscription.limits.${metric}`,
        ],
      },
    },
    { $inc: { [`subscription.usage.${metric}`]: safeAmount } },
    { returnDocument: 'after', lean: true }
  );

  if (!updatedOrg) {
    return {
      ok: false,
      status: 402,
      code: metric === 'quizzes' ? 'PLAN_LIMIT_EXHAUSTED' : 'PLAN_MODULE_LIMIT_REACHED',
      error: `Plan quota for ${metric} has been exhausted. Please purchase a plan via Razorpay to continue.`,
      subscription: await ensureOrgSubscription(orgId),
    };
  }

  let latestSub = updatedOrg.subscription;
  if (metric === 'quizzes' && Number(latestSub?.usage?.quizzes ?? 0) >= Number(latestSub?.limits?.quizzes ?? 0)) {
    const marked = await Organization.findOneAndUpdate(
      { id: orgId },
      { $set: { 'subscription.status': 'exhausted' } },
      { returnDocument: 'after', lean: true }
    );
    latestSub = marked?.subscription || { ...latestSub, status: 'exhausted' };
  }

  return { ok: true, subscription: latestSub };
}

export function issueAiSaveReceipt({ userId, orgId }) {
  return jwt.sign(
    { type: 'ai_save_receipt', userId, orgId, jti: nanoid(10) },
    getReceiptSecret(),
    { expiresIn: '2h' }
  );
}

export async function tryRedeemAiSaveReceipt({ receiptToken, userId, orgId }) {
  if (!receiptToken || typeof receiptToken !== 'string') return false;
  try {
    const decoded = jwt.verify(receiptToken, getReceiptSecret());
    if (
      decoded?.type !== 'ai_save_receipt' ||
      decoded.userId !== userId ||
      decoded.orgId !== orgId ||
      !decoded.jti
    ) {
      return false;
    }
    const res = await Organization.findOneAndUpdate(
      { id: orgId, redeemedAiReceipts: { $ne: decoded.jti } },
      { $push: { redeemedAiReceipts: { $each: [decoded.jti], $slice: -100 } } },
      { returnDocument: 'after', lean: true }
    );
    return Boolean(res);
  } catch {
    return false;
  }
}

async function resolveTargetWorkspace({ user, orgId, planId, organizationName }) {
  const existingOrg = orgId ? await organizationRepo.findById(orgId) : null;
  const isAdmin = user.role === 'admin';
  const isOwner = Boolean(existingOrg?.ownerId && existingOrg.ownerId === user.id);

  if (isAdmin || isOwner) {
    return { ok: true, org: existingOrg, createdNew: false };
  }

  // Active staff teacher under another Admin's organization cannot change shared institution billing
  if (user.role === 'teacher' && user.approvalStatus === 'active' && existingOrg) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Only your workspace owner or campus Administrator can manage shared institution plans.',
    };
  }

  // Newly signed-up pending teacher activating their own Free or Razorpay workspace
  const newOrgId = `org_${nanoid(8)}`;
  const cleanName = String(organizationName || `${user.name}'s Campus`).trim().slice(0, 80);
  const initialSub = createInitialSubscription(planId);
  const createdOrg = await organizationRepo.create({
    id: newOrgId,
    name: cleanName,
    type: 'school',
    ownerId: user.id,
    subscription: initialSub,
  });

  await User.updateOne(
    { id: user.id },
    {
      $set: {
        orgId: createdOrg.id,
        organizationId: createdOrg.id,
        organizationName: createdOrg.name,
        approvalStatus: 'active',
        status: 'Active',
        jobTitle: `${PLAN_CATALOG[planId]?.name || 'Starter'} Educator`,
      },
    }
  );

  return { ok: true, org: createdOrg, createdNew: true };
}

export async function purchasePlanForOrg({
  orgId,
  planId,
  user,
  paymentMethod = 'Razorpay Checkout',
  razorpayOrderId,
  razorpayPaymentId,
}) {
  if (!isValidPlanId(planId)) {
    return { ok: false, status: 400, error: 'Invalid plan selected.' };
  }

  const org = await organizationRepo.findById(orgId);
  if (!org) {
    return { ok: false, status: 404, error: 'Workspace organization not found' };
  }

  const plan = PLAN_CATALOG[planId];
  const prevHistory = Array.isArray(org.subscription?.purchaseHistory)
    ? org.subscription.purchaseHistory
    : [];
  const prevAllowCourses = Boolean(org.subscription?.features?.allowCourses);
  const wasFreeClaimed = Boolean(org.subscription?.freePlanClaimed);

  const nextSub = createInitialSubscription(planId, {
    id: `pur_${nanoid(8)}`,
    purchasedById: user?.id,
    purchasedByEmail: user?.email || user?.username,
    paymentMethod,
    razorpayOrderId,
    razorpayPaymentId,
    freePlanClaimed: wasFreeClaimed || planId === 'free',
  });
  nextSub.purchaseHistory = [...prevHistory.slice(-19), ...(nextSub.purchaseHistory || [])];

  const updatedOrg = await Organization.findOneAndUpdate(
    { id: orgId },
    { $set: { subscription: nextSub } },
    { returnDocument: 'after', lean: true }
  );

  const planRights = getPlanTeacherRights(planId);
  const teachers = await User.find({
    $or: [{ orgId }, { organizationId: orgId }],
    role: 'teacher',
    approvalStatus: 'active',
  }).lean();

  await Promise.all(
    teachers.map((t) => {
      const current = t.teacherRights || {};
      const isWorkspaceOwner = org.ownerId && org.ownerId === t.id;
      const unlockedCoursesByUpgrade = !prevAllowCourses && plan.features.allowCourses;
      const nextRights = isWorkspaceOwner
        ? { ...planRights }
        : {
            ...planRights,
            ...current,
            canManageCourses: !plan.features.allowCourses
              ? false
              : unlockedCoursesByUpgrade
              ? true
              : Boolean(current.canManageCourses ?? true),
          };
      return User.updateOne(
        { id: t.id },
        {
          $set: {
            teacherRights: nextRights,
            ...(isWorkspaceOwner ? { jobTitle: `${plan.name} Educator` } : {}),
          },
        }
      );
    })
  );

  await auditRepo.record({
    event: planId === 'free' ? 'Free Starter Plan Activated' : 'Razorpay Plan Purchased',
    details: `${user?.email || user?.id} activated [${plan.name}] (${plan.priceLabel}) — ${plan.limits.quizzes} quiz limit`,
    actor: user?.email || user?.username || user?.id,
    actorRole: user?.role || 'teacher',
    status: 'success',
    ip: 'app',
  });

  return { ok: true, organization: updatedOrg, subscription: updatedOrg.subscription };
}

export async function activateFreePlanForUser({ user, organizationName }) {
  if (user.role === 'learner') {
    return { ok: false, status: 403, error: 'Learners do not need paid or starter teaching plans.' };
  }
  const dbUser = await User.findOne({ id: user.id }).lean();
  if (dbUser?.hasUsedFreePlan) {
    return {
      ok: false,
      status: 403,
      error: 'Free Starter Pack has already been claimed. Purchase Basic, Standard, or Pro via Razorpay.',
    };
  }

  const currentOrgId = dbUser?.orgId || dbUser?.organizationId || user.orgId;
  const existingOrg = currentOrgId ? await organizationRepo.findById(currentOrgId) : null;
  if (existingOrg?.ownerId === user.id && existingOrg?.subscription?.freePlanClaimed) {
    return {
      ok: false,
      status: 403,
      error: 'This workspace already used its Free Starter allowance. Please buy a plan via Razorpay.',
    };
  }

  const resolved = await resolveTargetWorkspace({
    user: dbUser || user,
    orgId: currentOrgId,
    planId: 'free',
    organizationName,
  });
  if (!resolved.ok) return resolved;

  await User.updateOne(
    { id: user.id },
    {
      $set: {
        hasUsedFreePlan: true,
        approvalStatus: 'active',
        status: 'Active',
        teacherRights: getPlanTeacherRights('free'),
      },
    }
  );

  return purchasePlanForOrg({
    orgId: resolved.org.id,
    planId: 'free',
    user,
    paymentMethod: 'Free Starter Pack (₹0)',
  });
}

export async function createRazorpayOrderForPlan({ user, orgId, planId }) {
  if (user.role === 'learner') {
    return { ok: false, status: 403, error: 'Learners cannot purchase teaching plans.' };
  }
  if (!isPaidPlanId(planId)) {
    return { ok: false, status: 400, error: 'Invalid paid planId. Choose basic, standard, or pro.' };
  }

  const existingOrg = orgId ? await organizationRepo.findById(orgId) : null;
  const isOwnerOrAdmin =
    user.role === 'admin' || (existingOrg?.ownerId && existingOrg.ownerId === user.id);

  if (!isOwnerOrAdmin && user.role === 'teacher' && user.approvalStatus === 'active' && existingOrg) {
    return {
      ok: false,
      status: 403,
      error: 'Forbidden: Only your workspace owner or campus Administrator can modify institution billing.',
    };
  }

  const plan = PLAN_CATALOG[planId];
  const amountPaise = plan.priceInr * 100;
  const cfg = getRazorpayConfig();

  if (!cfg.configured && process.env.NODE_ENV === 'production') {
    return {
      ok: false,
      status: 503,
      error: 'Razorpay payment gateway credentials are not configured on the server.',
    };
  }

  let gatewayOrderId;
  let mode = cfg.configured ? 'razorpay' : 'sandbox';

  if (cfg.configured) {
    const authHeader = `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}`;
    const resp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `qb_${planId}_${Date.now().toString(36)}`,
        notes: {
          planId,
          userId: user.id,
          orgId: isOwnerOrAdmin ? existingOrg.id : 'new_workspace',
        },
      }),
    });

    if (!resp.ok) {
      const errText = (await resp.text()).slice(0, 200);
      return {
        ok: false,
        status: 502,
        error: `Razorpay order creation failed: ${errText || resp.status}`,
      };
    }
    const rzpOrder = await resp.json();
    gatewayOrderId = rzpOrder.id;
  } else {
    gatewayOrderId = `order_rzp_test_${nanoid(12)}`;
  }

  const targetOrderOrgId = isOwnerOrAdmin ? existingOrg.id : '__provision_on_verify__';
  await PaymentOrder.create({
    id: `po_${nanoid(10)}`,
    orderId: gatewayOrderId,
    planId,
    amountPaise,
    currency: 'INR',
    orgId: targetOrderOrgId,
    userId: user.id,
    mode,
    status: 'created',
  });

  return {
    ok: true,
    order: {
      orderId: gatewayOrderId,
      amountPaise,
      amountInr: plan.priceInr,
      currency: 'INR',
      keyId: cfg.keyId,
      mode,
      plan,
    },
  };
}

export async function mintSandboxRazorpayPayload({ orderId, userId }) {
  const cfg = getRazorpayConfig();
  if (cfg.configured || process.env.NODE_ENV === 'production') {
    return {
      ok: false,
      status: 403,
      error: 'Sandbox test completion is disabled when live Razorpay keys or production mode are active.',
    };
  }

  const order = await PaymentOrder.findOne({ orderId }).lean();
  if (!order) return { ok: false, status: 404, error: 'Payment order not found' };
  if (order.userId !== userId) return { ok: false, status: 403, error: 'Forbidden' };
  if (order.mode !== 'sandbox' || order.status !== 'created') {
    return { ok: false, status: 409, error: 'Order is already processed or not in sandbox mode' };
  }

  const paymentId = `pay_rzp_test_${nanoid(12)}`;
  const signature = crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return {
    ok: true,
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  };
}

export async function verifyRazorpayPaymentAndActivate({
  user,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  paymentMethod = 'Razorpay Checkout',
  organizationName,
}) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return {
      ok: false,
      status: 400,
      error: 'Missing Razorpay payment verification parameters (order_id, payment_id, signature).',
    };
  }

  const order = await PaymentOrder.findOne({ orderId: razorpay_order_id }).lean();
  if (!order) {
    return { ok: false, status: 404, error: 'Razorpay order not found' };
  }
  if (order.userId !== user.id && user.role !== 'admin') {
    return { ok: false, status: 403, error: 'Forbidden: Order belongs to another account' };
  }
  if (order.status === 'paid') {
    return { ok: false, status: 409, error: 'Payment order has already been redeemed' };
  }

  const cfg = getRazorpayConfig();
  const expectedSig = crypto
    .createHmac('sha256', cfg.keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(razorpay_signature), 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  const validSignature =
    sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

  if (!validSignature) {
    await PaymentOrder.updateOne({ orderId: razorpay_order_id }, { $set: { status: 'failed' } });
    await auditRepo.record({
      event: 'Razorpay Signature Verification Failed',
      details: `Rejected forged or tampered payment signature for order ${razorpay_order_id}`,
      actor: user?.email || user?.id,
      actorRole: user?.role || 'teacher',
      status: 'error',
      ip: 'app',
    });
    return { ok: false, status: 400, error: 'Invalid Razorpay payment signature' };
  }

  // Atomically mark order paid to block concurrent/duplicate verification replay
  const claimedOrder = await PaymentOrder.findOneAndUpdate(
    { orderId: razorpay_order_id, status: 'created' },
    {
      $set: {
        status: 'paid',
        paymentId: String(razorpay_payment_id),
        signature: String(razorpay_signature),
        paidAt: new Date().toISOString(),
      },
    },
    { returnDocument: 'after', lean: true }
  );

  if (!claimedOrder) {
    return { ok: false, status: 409, error: 'Payment order already processed' };
  }

  const dbUser = await User.findOne({ id: user.id }).lean();
  const resolved = await resolveTargetWorkspace({
    user: dbUser || user,
    orgId: order.orgId === '__provision_on_verify__' ? null : order.orgId,
    planId: order.planId,
    organizationName,
  });
  if (!resolved.ok) return resolved;

  if (resolved.createdNew) {
    await PaymentOrder.updateOne({ id: claimedOrder.id }, { $set: { orgId: resolved.org.id } });
  }

  return purchasePlanForOrg({
    orgId: resolved.org.id,
    planId: order.planId,
    user: dbUser || user,
    paymentMethod,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });
}

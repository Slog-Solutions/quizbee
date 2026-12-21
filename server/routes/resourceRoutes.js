import express from 'express';
import { nanoid } from 'nanoid';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { authenticateToken } from '../middleware/auth.js';
import {
  requirePermission,
  scopeFilter,
  canAccess,
  resolveTenantPlacement,
  stripProtectedTenantFields,
} from '../auth/rbac.js';
import { toPublicResource } from '../serializers/resource.js';
import { normalizeResourceQuestions, validateQuestion } from '../questionTypes/index.js';
import { isUnsafeUrlProtocol, sanitizeSafeMediaUrl } from '../questionTypes/shared.js';
import {
  checkAndConsumeQuota,
  checkSubscriptionActive,
  tryRedeemAiSaveReceipt,
} from '../services/planService.js';

const router = express.Router();

const collectMediaUrls = (body = {}) => {
  const urls = [];
  if (body.coverImage) urls.push(body.coverImage);
  if (body.mediaUrl) urls.push(body.mediaUrl);
  if (body.video?.url) urls.push(body.video.url);
  for (const s of body.slides || []) {
    if (s?.mediaUrl) urls.push(s.mediaUrl);
  }
  for (const p of body.passages || []) {
    if (p?.mediaUrl) urls.push(p.mediaUrl);
  }
  for (const fc of body.flashcards || []) {
    if (fc?.mediaUrl) urls.push(fc.mediaUrl);
  }
  for (const q of body.questions || []) {
    if (q?.mediaUrl) urls.push(q.mediaUrl);
    if (q?.media?.url) urls.push(q.media.url);
    if (q?.config?.imageUrl) urls.push(q.config.imageUrl);
    for (const opt of q?.options || []) {
      if (opt?.imageUrl) urls.push(opt.imageUrl);
      if (opt?.mediaUrl) urls.push(opt.mediaUrl);
    }
  }
  return urls;
};

const sanitizeResourceMediaFields = (payload = {}) => {
  if (payload.coverImage !== undefined) payload.coverImage = sanitizeSafeMediaUrl(payload.coverImage);
  if (payload.mediaUrl !== undefined) payload.mediaUrl = sanitizeSafeMediaUrl(payload.mediaUrl);
  if (payload.video && typeof payload.video === 'object' && payload.video.url !== undefined) {
    payload.video = { ...payload.video, url: sanitizeSafeMediaUrl(payload.video.url) };
  }
  if (Array.isArray(payload.slides)) {
    payload.slides = payload.slides.map((s) =>
      s?.mediaUrl !== undefined ? { ...s, mediaUrl: sanitizeSafeMediaUrl(s.mediaUrl) } : s
    );
  }
  if (Array.isArray(payload.passages)) {
    payload.passages = payload.passages.map((p) =>
      p?.mediaUrl !== undefined ? { ...p, mediaUrl: sanitizeSafeMediaUrl(p.mediaUrl) } : p
    );
  }
  if (Array.isArray(payload.flashcards)) {
    payload.flashcards = payload.flashcards.map((fc) =>
      fc?.mediaUrl !== undefined ? { ...fc, mediaUrl: sanitizeSafeMediaUrl(fc.mediaUrl) } : fc
    );
  }
};

const canViewAnswerKeys = (req) =>
  req.user?.role === 'admin' ||
  (Array.isArray(req.permissions) &&
    (req.permissions.includes('content.create') || req.permissions.includes('content.edit')));

// GET /api/resources
router.get('/', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const includeAnswerKey = canViewAnswerKeys(req);
  const filter = scopeFilter(req.scope, 'resource');
  const [list, accommodations] = await Promise.all([
    resourceRepo.findAll(filter),
    !includeAnswerKey ? accommodationRepo.findByUserId(req.user.id) : Promise.resolve(null),
  ]);
  return res.json(list.map((r) => toPublicResource(r, { includeAnswerKey, accommodations })));
});

// GET /api/resources/:id
router.get('/:id', authenticateToken, requirePermission('content.read'), async (req, res) => {
  const item = await resourceRepo.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Resource not found' });

  if (!canAccess(req.scope, item, 'resource')) {
    return res.status(403).json({
      error: 'Forbidden: Resource is draft or outside your institution scope',
    });
  }

  const includeAnswerKey = canViewAnswerKeys(req);
  const accommodations = !includeAnswerKey ? await accommodationRepo.findByUserId(req.user.id) : null;
  return res.json(toPublicResource(item, { includeAnswerKey, accommodations }));
});

// POST /api/resources
router.post('/', authenticateToken, requirePermission('content.create'), async (req, res) => {
  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: true,
    defaultVisibility: 'org',
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeBody = stripProtectedTenantFields(req.body);
  const aiDraftReceipt = safeBody.aiDraftReceipt;
  delete safeBody.aiDraftReceipt;

  if (collectMediaUrls(safeBody).some((u) => isUnsafeUrlProtocol(u))) {
    return res.status(400).json({ error: 'Unsafe media URL protocol rejected' });
  }
  sanitizeResourceMediaFields(safeBody);

  if (Array.isArray(safeBody.questions)) {
    for (const q of safeBody.questions) {
      const check = validateQuestion(q);
      if (!check.valid) {
        return res.status(400).json({ error: `Invalid question (${q?.type || 'unknown'}): ${check.errors.join('; ')}` });
      }
    }
    safeBody.questions = normalizeResourceQuestions(safeBody.questions);
  }

  // Redeem valid one-time AI preview receipt if present so saving an already-generated draft doesn't double-charge quota
  const redeemedFromAi = await tryRedeemAiSaveReceipt({
    receiptToken: aiDraftReceipt,
    userId: req.user.id,
    orgId: placement.orgId,
  });

  if (!redeemedFromAi) {
    const quota = await checkAndConsumeQuota(placement.orgId, 'quizzes', 1);
    if (!quota.ok) {
      return res.status(quota.status).json({ error: quota.error, code: quota.code, subscription: quota.subscription });
    }
  }

  const created = await resourceRepo.create({
    ...safeBody,
    id: `res_${nanoid(8)}`,
    ownerId: req.user.id,
    ownerName: req.user.name,
    orgId: placement.orgId,
    organizationId: placement.organizationId,
    visibility: placement.visibility,
  });
  return res.status(201).json(toPublicResource(created, { includeAnswerKey: true }));
});

// PUT /api/resources/:id
router.put('/:id', authenticateToken, requirePermission('content.edit'), async (req, res) => {
  const existing = await resourceRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Resource not found' });
  if (!canAccess(req.scope, existing, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Cannot edit resource outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the resource creator can edit this resource' });
  }

  const activeSub = await checkSubscriptionActive(req.scope.orgId);
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({
      error: activeSub.error,
      code: activeSub.code,
      subscription: activeSub.subscription,
    });
  }

  const placement = resolveTenantPlacement(req.scope, req.body, {
    validateVisibility: req.body?.visibility !== undefined,
    defaultVisibility: existing.visibility,
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const safeUpdates = stripProtectedTenantFields(req.body);
  if (collectMediaUrls(safeUpdates).some((u) => isUnsafeUrlProtocol(u))) {
    return res.status(400).json({ error: 'Unsafe media URL protocol rejected' });
  }
  sanitizeResourceMediaFields(safeUpdates);

  if (req.body?.visibility !== undefined) {
    safeUpdates.visibility = placement.visibility;
  }
  if (Array.isArray(safeUpdates.questions)) {
    for (const q of safeUpdates.questions) {
      const check = validateQuestion(q);
      if (!check.valid) {
        return res.status(400).json({ error: `Invalid question (${q?.type || 'unknown'}): ${check.errors.join('; ')}` });
      }
    }
    safeUpdates.questions = normalizeResourceQuestions(safeUpdates.questions);
  }

  const updated = await resourceRepo.updateById(req.params.id, safeUpdates);
  return res.json(toPublicResource(updated, { includeAnswerKey: true }));
});

// DELETE /api/resources/:id
router.delete('/:id', authenticateToken, requirePermission('content.delete'), async (req, res) => {
  const existing = await resourceRepo.findById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Resource not found' });
  if (!canAccess(req.scope, existing, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Cannot delete resource outside your scope' });
  }
  if (req.user.role === 'teacher' && existing.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden: Only the resource creator can delete this resource' });
  }
  const activeSub = await checkSubscriptionActive(req.scope.orgId);
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({
      error: activeSub.error,
      code: activeSub.code,
      subscription: activeSub.subscription,
    });
  }
  await resourceRepo.deleteById(req.params.id);
  return res.json({ success: true, message: 'Resource deleted' });
});

export default router;

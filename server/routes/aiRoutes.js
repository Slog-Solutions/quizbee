import express from 'express';
import { nanoid } from 'nanoid';
import { authenticateToken } from '../middleware/auth.js';
import { requirePermission, canAccess, resolveTenantPlacement } from '../auth/rbac.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { courseRepo } from '../repositories/courseRepo.js';
import { classRepo } from '../repositories/classRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { reportRepo } from '../repositories/reportRepo.js';
import { toPublicResource } from '../serializers/resource.js';
import { normalizeResourceQuestions } from '../questionTypes/index.js';
import {
  checkAndConsumeQuota,
  checkSubscriptionActive,
  issueAiSaveReceipt,
} from '../services/planService.js';
import {
  getAiStatus,
  generateActivityWithAi,
  regenerateSingleQuestionWithAi,
  generateCourseOutlineWithAi,
  analyzeReportWithAi,
  analyzeCampusWithAi,
  generateStudyCoachWithAi,
} from '../services/aiService.js';

const router = express.Router();

const assignResourceToClass = async ({ req, resource, classDoc, dueDate }) => {
  const rosterIds = (classDoc.roster || []).map((r) => r.userId).filter(Boolean);
  if (rosterIds.length === 0) return [];
  const learners = await userRepo.findAllSafe({ id: { $in: rosterIds }, role: 'learner' });
  if (learners.length === 0) return [];

  const toCreate = learners.map((learner) => ({
    id: `asgn_${nanoid(8)}`,
    resourceId: resource.id,
    resourceTitle: resource.title,
    resourceType: resource.type || 'quiz',
    assignedById: req.user.id,
    assignedByName: req.user.name,
    department: classDoc.subject || learner.department || 'General Studies',
    orgId: req.scope.orgId,
    classId: classDoc.id,
    className: classDoc.name || '',
    assigneeId: learner.id,
    assigneeName: learner.name,
    assigneeEmail: learner.email || '',
    dueDate: String(dueDate || new Date(Date.now() + 7 * 86400000).toISOString()),
    mandatory: true,
    passingScorePercent: Number(resource.passingScorePercent ?? 70),
    status: 'pending',
    scorePercent: 0,
  }));

  return assignmentRepo.createMany(toCreate);
};

// GET /api/ai/status (Authenticated engine & provider capability check)
router.get('/status', authenticateToken, (_req, res) => {
  return res.json(getAiStatus());
});

/**
 * POST /api/ai/generate
 * Generates academic quizzes, lessons, presentations, flashcards, or worksheets.
 * Optional automation: autoSave:true persists to Library; classId auto-assigns to class roster.
 */
router.post('/generate', authenticateToken, requirePermission('ai.generate'), async (req, res) => {
  const {
    topic = 'Cellular Biology & Homeostasis',
    sourceType = 'prompt',
    content = '',
    url = '',
    questionCount = 5,
    difficulty = 'intermediate',
    activityType = 'quiz',
    questionTypes = ['multiple_choice', 'true_false', 'multiple_select', 'short_text'],
    includeExplanations = true,
    gradeLevel = 'High School & College',
    autoSave = false,
    status = 'draft',
    classId = '',
    dueDate = '',
  } = req.body || {};

  if (autoSave && !req.permissions?.includes('content.create')) {
    return res.status(403).json({
      error: 'Forbidden: Teacher quiz-creation rights are required to save generated activities.',
    });
  }
  if (autoSave && classId && !req.permissions?.includes('assignment.assign')) {
    return res.status(403).json({
      error: 'Forbidden: Teacher assignment rights are required to auto-assign generated work.',
    });
  }

  if (
    (sourceType === 'pasted' && !String(content || '').trim() && !String(topic || '').trim()) ||
    ((sourceType === 'url' || sourceType === 'youtube') && !String(url || '').trim() && !String(topic || '').trim())
  ) {
    return res.status(400).json({ error: 'Provide source text, URL, or academic topic before generating.' });
  }

  let targetClass = null;
  if (autoSave && classId) {
    targetClass = await classRepo.findById(classId);
    if (!targetClass) return res.status(404).json({ error: 'Target class not found' });
    if (!canAccess(req.scope, targetClass, 'class')) {
      return res.status(403).json({ error: 'Forbidden: Class is outside your institution scope' });
    }
  }

  const quota = await checkAndConsumeQuota(req.scope.orgId, 'quizzes', 1);
  if (!quota.ok) {
    return res.status(quota.status).json({
      error: quota.error,
      code: quota.code,
      subscription: quota.subscription,
    });
  }
  let latestSubscription = quota.subscription;

  const generated = await generateActivityWithAi({
    topic,
    sourceType,
    content,
    url,
    questionCount,
    difficulty,
    activityType,
    questionTypes: Array.isArray(questionTypes) ? questionTypes : ['multiple_choice'],
    includeExplanations: Boolean(includeExplanations),
    gradeLevel,
  });

  let savedResource = null;
  let assignedCount = 0;

  if (autoSave) {
    const placement = resolveTenantPlacement(req.scope, { classId: targetClass?.id || undefined }, {
      defaultVisibility: targetClass ? 'class' : 'org',
    });
    if (!placement.ok) {
      return res.status(placement.status).json({ error: placement.error });
    }

    const createdDoc = await resourceRepo.create({
      id: `res_${nanoid(8)}`,
      title: generated.title,
      description: generated.description,
      type: generated.type,
      ownerId: req.user.id,
      ownerName: req.user.name,
      orgId: placement.orgId,
      organizationId: placement.organizationId,
      classId: targetClass?.id || undefined,
      visibility: placement.visibility,
      status: status === 'published' || targetClass ? 'published' : 'draft',
      tags: ['AI Generated', String(difficulty), String(generated.type).toUpperCase()],
      subjects: [targetClass?.subject || String(topic).split(/[:,-]/)[0].trim() || 'Academic'],
      estimatedMinutes: generated.estimatedMinutes,
      slides: generated.slides || [],
      flashcards: generated.flashcards || [],
      questions: normalizeResourceQuestions(generated.questions),
    });

    savedResource = toPublicResource(createdDoc, { includeAnswerKey: true });

    if (targetClass) {
      const asgnQuota = await checkAndConsumeQuota(placement.orgId, 'assignments', 1);
      if (asgnQuota.ok) {
        latestSubscription = asgnQuota.subscription;
        const assigned = await assignResourceToClass({
          req,
          resource: savedResource,
          classDoc: targetClass,
          dueDate,
        });
        assignedCount = assigned.length;
      }
    }
  }

  const aiDraftReceipt = !autoSave
    ? issueAiSaveReceipt({ userId: req.user.id, orgId: req.scope.orgId })
    : undefined;

  return res.json({
    success: true,
    sourceType,
    provider: generated.provider,
    aiModel: generated.aiModel,
    assignedCount,
    savedResource,
    aiDraftReceipt,
    subscription: latestSubscription,
    resource: {
      id: savedResource?.id || `res_ai_${Date.now()}`,
      title: generated.title,
      description: generated.description,
      type: generated.type,
      difficulty,
      topic: generated.topic || topic,
      questionCount: generated.questions.length,
      estimatedMinutes: generated.estimatedMinutes,
      slides: generated.slides || [],
      flashcards: generated.flashcards || [],
      questions: generated.publicQuestions,
      learningObjectives: generated.learningObjectives,
      generatedAt: new Date().toISOString(),
      aiModel: generated.aiModel,
    },
  });
});

/**
 * POST /api/ai/regenerate-question
 * Replaces a single item with a fresh AI-synthesized alternative.
 */
router.post('/regenerate-question', authenticateToken, requirePermission('ai.generate'), async (req, res) => {
  const activeSub = await checkSubscriptionActive(req.scope.orgId);
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code, subscription: activeSub.subscription });
  }
  const { topic, content, existingQuestion, difficulty, questionType } = req.body || {};
  const result = await regenerateSingleQuestionWithAi({
    topic,
    content,
    existingQuestion,
    difficulty,
    questionType,
  });
  return res.json({
    success: true,
    provider: result.provider,
    aiModel: result.aiModel,
    question: result.question,
  });
});

/**
 * POST /api/ai/automate-course
 * Automatically builds a multi-module academic Course plus each module's learning Resource in MongoDB.
 */
router.post('/automate-course', authenticateToken, requirePermission('ai.generate'), async (req, res) => {
  if (!req.permissions?.includes('course.manage') || !req.permissions?.includes('content.create')) {
    return res.status(403).json({
      error: 'Forbidden: Teacher course-management and quiz-creation rights are required.',
    });
  }

  const {
    topic = 'Foundations of Biology',
    content = '',
    moduleCount = 3,
    difficulty = 'intermediate',
    gradeLevel = 'High School & College',
    classId = '',
    publishImmediately = true,
  } = req.body || {};

  if (!String(topic || '').trim() && !String(content || '').trim()) {
    return res.status(400).json({ error: 'Provide a course topic or syllabus notes before generating.' });
  }

  const safeModCount = Math.min(Math.max(Number(moduleCount) || 3, 2), 6);
  const activeSub = await checkSubscriptionActive(req.scope.orgId, {
    requiredFeature: 'allowAiCourseBuilder',
  });
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code, subscription: activeSub.subscription });
  }
  const remQuizzes =
    Number(activeSub.subscription?.limits?.quizzes || 0) -
    Number(activeSub.subscription?.usage?.quizzes || 0);
  if (remQuizzes < safeModCount) {
    return res.status(402).json({
      error: `Building a ${safeModCount}-module course requires ${safeModCount} quiz slots, but only ${Math.max(0, remQuizzes)} remain in your plan.`,
      code: 'PLAN_MODULE_LIMIT_REACHED',
      subscription: activeSub.subscription,
    });
  }

  const courseQuota = await checkAndConsumeQuota(req.scope.orgId, 'courses', 1, {
    requiredFeature: 'allowAiCourseBuilder',
  });
  if (!courseQuota.ok) {
    return res.status(courseQuota.status).json({ error: courseQuota.error, code: courseQuota.code, subscription: courseQuota.subscription });
  }
  let latestCourseSub = courseQuota.subscription;

  let targetClass = null;
  if (classId) {
    targetClass = await classRepo.findById(classId);
    if (!targetClass) return res.status(404).json({ error: 'Target class not found' });
    if (!canAccess(req.scope, targetClass, 'class')) {
      return res.status(403).json({ error: 'Forbidden: Class outside your scope' });
    }
  }

  const plan = await generateCourseOutlineWithAi({
    topic,
    content,
    moduleCount,
    difficulty,
    gradeLevel,
  });

  const placement = resolveTenantPlacement(req.scope, { classId: targetClass?.id || undefined }, {
    defaultVisibility: targetClass ? 'class' : 'org',
  });
  if (!placement.ok) {
    return res.status(placement.status).json({ error: placement.error });
  }

  const quizBatchQuota = await checkAndConsumeQuota(
    req.scope.orgId,
    'quizzes',
    plan.modules.length || safeModCount
  );
  if (!quizBatchQuota.ok) {
    return res.status(quizBatchQuota.status).json({
      error: quizBatchQuota.error,
      code: quizBatchQuota.code,
      subscription: quizBatchQuota.subscription,
    });
  }
  latestCourseSub = quizBatchQuota.subscription;

  const createdResources = [];
  const courseModules = [];

  for (let i = 0; i < plan.modules.length; i++) {
    const mod = plan.modules[i];
    const act = mod.activity;
    const savedRes = await resourceRepo.create({
      id: `res_${nanoid(8)}`,
      title: mod.moduleTitle,
      description: act.description,
      type: act.type,
      ownerId: req.user.id,
      ownerName: req.user.name,
      orgId: placement.orgId,
      organizationId: placement.organizationId,
      classId: targetClass?.id || undefined,
      visibility: placement.visibility,
      status: publishImmediately ? 'published' : 'draft',
      tags: ['AI Course', difficulty],
      subjects: [targetClass?.subject || String(topic).split(/[:,-]/)[0].trim() || 'Academic'],
      estimatedMinutes: act.estimatedMinutes,
      slides: act.slides || [],
      flashcards: act.flashcards || [],
      questions: normalizeResourceQuestions(act.questions),
    });

    createdResources.push(toPublicResource(savedRes, { includeAnswerKey: true }));
    courseModules.push({
      id: `mod_${nanoid(6)}`,
      title: mod.moduleTitle,
      resourceId: savedRes.id,
      resourceType: savedRes.type,
      order: i + 1,
      minScoreToUnlock: mod.minScoreToUnlock,
      estimatedMinutes: savedRes.estimatedMinutes || 10,
    });
  }

  const course = await courseRepo.create({
    id: `crs_${nanoid(8)}`,
    title: plan.title,
    description: plan.description,
    coverImage: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&auto=format&fit=crop&q=80',
    orgId: placement.orgId,
    organizationId: placement.organizationId,
    classId: targetClass?.id || undefined,
    ownerId: req.user.id,
    ownerName: req.user.name,
    subjects: [targetClass?.subject || String(topic).split(/[:,-]/)[0].trim() || 'Academic'],
    status: publishImmediately ? 'published' : 'draft',
    modules: courseModules,
  });

  return res.status(201).json({
    success: true,
    provider: plan.provider,
    course,
    createdResources,
    subscription: latestCourseSub,
  });
});

/**
 * POST /api/ai/analyze-report/:reportId
 * Analyzes real class report accuracy & distractor metrics and prepares a remedial practice quiz.
 */
router.post('/analyze-report/:reportId', authenticateToken, requirePermission('report.read'), async (req, res) => {
  const activeSub = await checkSubscriptionActive(req.scope.orgId, {
    requiredFeature: 'allowAiReportInsights',
  });
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code, subscription: activeSub.subscription });
  }
  const report = await reportRepo.findByIdOrSessionId(req.params.reportId);
  if (!report) return res.status(404).json({ error: 'Report not found' });
  if (!canAccess(req.scope, report, 'report')) {
    return res.status(403).json({ error: 'Forbidden: Report outside your institution scope' });
  }

  const resource = report.resourceId ? await resourceRepo.findById(report.resourceId) : null;
  const analysis = await analyzeReportWithAi(report, resource);

  return res.json({
    success: true,
    analysis,
  });
});

/**
 * POST /api/ai/analyze-campus
 * Executive Admin AI advisor summarizing school/college completion, mastery, and bottlenecks.
 */
router.post('/analyze-campus', authenticateToken, requirePermission('org.admin'), async (req, res) => {
  const activeSub = await checkSubscriptionActive(req.scope.orgId);
  if (!activeSub.ok) {
    return res.status(activeSub.status).json({ error: activeSub.error, code: activeSub.code, subscription: activeSub.subscription });
  }
  const { kpis = {}, classProgress = [], courseProgress = [] } = req.body || {};
  const analysis = await analyzeCampusWithAi({ kpis, classProgress, courseProgress });
  return res.json({ success: true, analysis });
});

/**
 * POST /api/ai/study-coach
 * Learner AI Study Coach for concept explanations, flashcard memory hooks, and revision plans.
 */
router.post('/study-coach', authenticateToken, requirePermission('learn.participate'), async (req, res) => {
  const { mode = 'study_plan', topic = '', questionPrompt = '', explanation = '', front = '', back = '' } =
    req.body || {};
  if (
    !String(topic || '').trim() &&
    !String(questionPrompt || '').trim() &&
    !String(front || '').trim()
  ) {
    return res.status(400).json({ error: 'Provide a topic, question, or flashcard concept for study coaching.' });
  }
  const coach = await generateStudyCoachWithAi({
    mode,
    topic,
    questionPrompt,
    explanation,
    front,
    back,
  });
  return res.json({ success: true, coach });
});

export default router;

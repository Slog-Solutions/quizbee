import express from 'express';
import { nanoid } from 'nanoid';
import { sessionRepo } from '../repositories/sessionRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { assignmentRepo } from '../repositories/assignmentRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { reportService } from '../services/reportService.js';
import { gradeQuestionResponse } from '../grading/index.js';
import { toPublicResource, toPublicParticipant } from '../serializers/resource.js';
import { checkAndConsumeQuota } from '../services/planService.js';
import { broadcastSessionViews } from '../sockets/sessionSocket.js';
import { buildQuestionStartFields, buildPauseToggleFields } from '../../shared/sessionTimer.ts';
import {
  authenticateToken,
  generatePlayerToken,
  verifyPlayerToken,
  verifyTokenValue,
} from '../middleware/auth.js';
import { requirePermission, scopeFilter, canAccess, resolveScope, getUserPermissions } from '../auth/rbac.js';

const router = express.Router();

const generateJoinCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const serializeSessionForPublic = (
  session,
  { viewerPid = null, selfCompletedPid = null } = {}
) => {
  const isCompleted = session.status === 'completed';
  const publicParticipants = {};
  for (const [pid, p] of Object.entries(session.participants || {})) {
    const isFinishedViewer = Boolean(
      (selfCompletedPid && pid === selfCompletedPid) ||
        (session.mode === 'async_assignment' && pid === viewerPid && Boolean(p?.asyncSubmitted))
    );
    const includeScore = Boolean(isCompleted || isFinishedViewer);
    const includeAnswers = Boolean(
      isFinishedViewer || (isCompleted && viewerPid && pid === viewerPid)
    );
    publicParticipants[pid] = toPublicParticipant(p, { includeAnswers, includeScore });
  }
  return { ...session, participants: publicParticipants };
};

const emitSessionViews = async (req, session, extraHostEvent = null) => {
  const io = req.app?.get?.('io');
  if (!io || !session) return;
  await broadcastSessionViews(io, session).catch(() => {});
  if (extraHostEvent?.name && session.joinCode) {
    io.to(`session:${session.joinCode}:host`).emit(extraHostEvent.name, extraHostEvent.payload);
  }
};

// GET /api/sessions (Permission: session.read + tenant scope; hides solo learner self-play sessions)
router.get('/', authenticateToken, requirePermission('session.read'), async (req, res) => {
  const list = await sessionRepo.findAll({
    selfPlay: { $ne: true },
    ...scopeFilter(req.scope, 'session'),
  });
  return res.json(list);
});

// GET /api/sessions/:code (Public session check; NEVER includes answer key unless verified in-scope DB host)
router.get('/:code', async (req, res) => {
  const session = await sessionRepo.findByCodeOrId(req.params.code);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const resource = await resourceRepo.findById(session.resourceId);

  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
  let isHost = false;
  let callerId = null;

  if (bearerToken) {
    try {
      const decoded = verifyTokenValue(bearerToken);
      if (decoded?.type !== 'player' && decoded?.id) {
        const dbUser = await userRepo.findByIdSafe(decoded.id);
        if (dbUser && dbUser.status !== 'Suspended' && dbUser.approvalStatus !== 'suspended') {
          callerId = dbUser.id;
          if (getUserPermissions(dbUser).includes('session.host')) {
            const scope = await resolveScope(dbUser);
            if (canAccess(scope, session, 'session')) {
              isHost = true;
            }
          }
        }
      }
    } catch {}
  }

  let viewerPid = null;
  const rawPlayerTokenHeader = req.headers['x-player-token'];
  if (rawPlayerTokenHeader) {
    try {
      const dp = verifyPlayerToken(rawPlayerTokenHeader);
      if (dp.code === session.joinCode && session.participants?.[dp.pid]) {
        viewerPid = dp.pid;
      }
    } catch {}
  }

  // Never leak solo learner self-play sessions to third parties
  if (session.selfPlay && callerId !== session.hostId && !viewerPid) {
    return res.status(403).json({ error: 'Forbidden: Private self-play session' });
  }

  if (!viewerPid && callerId) {
    const matched = Object.values(session.participants || {}).find((p) => p.userId === callerId);
    if (matched) viewerPid = matched.id;
  }

  const accommodations = !isHost && callerId ? await accommodationRepo.findByUserId(callerId) : null;

  return res.json({
    ...(isHost ? session : serializeSessionForPublic(session, { viewerPid })),
    accommodations: accommodations || undefined,
    resource: resource
      ? toPublicResource(resource, {
          includeAnswerKey: isHost,
          revealedQuestionIndex: isHost
            ? -1
            : session.showQuestionAnswers
            ? session.currentQuestionIndex
            : -1,
          accommodations,
        })
      : null,
  });
});

// POST /api/sessions (Create session - Permission: session.host)
router.post('/', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const { resourceId, mode, settings, resourceTitle, resourceType, classId } = req.body;
  const resource = resourceId ? await resourceRepo.findById(resourceId) : null;
  if (resource && !canAccess(req.scope, resource, 'resource')) {
    return res.status(403).json({ error: 'Forbidden: Resource outside your tenant scope' });
  }

  const quota = await checkAndConsumeQuota(req.scope.orgId, 'sessions', 1);
  if (!quota.ok) {
    return res.status(quota.status).json({ error: quota.error, code: quota.code, subscription: quota.subscription });
  }

  const joinCode = generateJoinCode();

  const created = await sessionRepo.create({
    id: `sess_${nanoid(8)}`,
    joinCode,
    resourceId: resource?.id || resourceId || 'res_bio_1',
    resourceTitle: resource?.title || resourceTitle || 'Quizbee Assessment',
    resourceType: resource?.type || resourceType || 'quiz',
    hostId: req.user.id,
    hostName: req.user.name,
    orgId: req.scope.orgId,
    classId: classId || undefined,
    mode: mode || 'live_instructor',
    status: 'waiting',
    currentQuestionIndex: 0,
    showQuestionAnswers: false,
    showLeaderboard: false,
    settings: {
      shuffleQuestions: false,
      shuffleOptions: true,
      showMemesAndSounds: true,
      timerMultiplier: 1,
      ...settings,
    },
    participants: {},
  });

  return res.status(201).json(created);
});

// POST /api/sessions/self-play (Any authenticated user launches self-paced published activity)
router.post('/self-play', authenticateToken, async (req, res) => {
  const { resourceId, avatar = '🐝', assignmentId } = req.body;
  if (!resourceId) {
    return res.status(400).json({ error: 'resourceId is required' });
  }

  const resource = await resourceRepo.findById(resourceId);
  if (!resource) {
    return res.status(404).json({ error: 'Activity resource not found' });
  }

  if (req.user.role === 'learner' && resource.status !== 'published') {
    return res.status(403).json({ error: 'Forbidden: Draft activities cannot be launched by learners' });
  }

  let validatedAssignmentId = undefined;
  if (assignmentId) {
    const asgn = await assignmentRepo.findById(assignmentId);
    if (asgn && (asgn.assigneeId === req.user.id || asgn.assigneeEmail === req.user.email)) {
      validatedAssignmentId = asgn.id;
    }
  }

  const joinCode = generateJoinCode();
  const participantId = `p_${nanoid(7)}`;
  const participant = {
    id: participantId,
    userId: req.user.id,
    name: String(req.user.name || 'Learner').slice(0, 60),
    avatar,
    email: req.user.email,
    score: 0,
    streak: 0,
    accuracyPercent: 0,
    currentQuestionIndex: 0,
    answers: {},
    isFinished: false,
    ready: true,
    joinedAt: new Date().toISOString(),
  };

  const created = await sessionRepo.create({
    id: `sess_${nanoid(8)}`,
    joinCode,
    resourceId: resource.id,
    resourceTitle: resource.title,
    resourceType: resource.type,
    hostId: req.user.id,
    hostName: req.user.name,
    orgId: req.scope.orgId,
    classId: req.body.classId || undefined,
    mode: 'live_participant',
    selfPlay: true,
    assignmentId: validatedAssignmentId,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    currentQuestionIndex: 0,
    showQuestionAnswers: false,
    showLeaderboard: false,
    settings: {
      shuffleQuestions: false,
      shuffleOptions: true,
      showMemesAndSounds: true,
      timerMultiplier: 1,
    },
    participants: { [participantId]: participant },
  });

  const playerToken = generatePlayerToken({
    code: joinCode,
    pid: participantId,
    userId: req.user.id,
  });

  const accommodations = await accommodationRepo.findByUserId(req.user.id);

  return res.status(201).json({
    success: true,
    playerToken,
    participantId,
    participant: toPublicParticipant(participant, { includeAnswers: false, includeScore: false }),
    session: serializeSessionForPublic(created, { viewerPid: participantId }),
    accommodations: accommodations || undefined,
    resource: toPublicResource(resource, { includeAnswerKey: false, accommodations }),
  });
});

// POST /api/sessions/:code/complete-self (Player finishes self-play & generates Attempt + Report)
router.post('/:code/complete-self', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const rawPlayerToken =
    req.headers['x-player-token'] ||
    req.body.playerToken ||
    (req.headers['authorization']?.startsWith('Bearer ') ? req.headers['authorization'].split(' ')[1] : null);

  if (!rawPlayerToken) {
    return res.status(401).json({ error: 'Player Token Required' });
  }

  let decodedPlayer;
  try {
    decodedPlayer = verifyPlayerToken(rawPlayerToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired playerToken' });
  }

  if (decodedPlayer.code !== clean) {
    return res.status(403).json({ error: 'playerToken does not match this session code' });
  }

  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const participant = session.participants?.[decodedPlayer.pid];
  if (!participant) return res.status(404).json({ error: 'Participant not found' });

  const isSelfPlayOwner =
    session.mode === 'live_participant' && session.hostId && session.hostId === participant.userId;
  const isAsyncParticipant = session.mode === 'async_assignment';

  if (!isSelfPlayOwner && !isAsyncParticipant) {
    return res.status(403).json({ error: 'Only self-paced quiz or assignment participants can submit completion directly' });
  }

  let updated;
  if (isSelfPlayOwner) {
    updated = await sessionRepo.updateFields(clean, {
      status: 'completed',
      isPaused: false,
      pausedAt: null,
      endedAt: new Date().toISOString(),
    });
  } else {
    await sessionRepo.updateFields(clean, {
      [`participants.${decodedPlayer.pid}.isFinished`]: true,
      [`participants.${decodedPlayer.pid}.asyncSubmitted`]: true,
    });
    updated = await sessionRepo.findByCodeOrId(clean);
  }
  const report = await reportService.buildFromSession(updated);

  let completedAssignment = null;
  if (session.assignmentId) {
    const asgn = await assignmentRepo.findById(session.assignmentId);
    if (
      asgn &&
      (asgn.assigneeId === participant.userId ||
        asgn.assigneeEmail === participant.email)
    ) {
      completedAssignment = await assignmentRepo.updateById(asgn.id, {
        status: 'completed',
        scorePercent: Number(updated?.participants?.[decodedPlayer.pid]?.accuracyPercent) || 0,
        completedAt: new Date().toISOString(),
      });
    }
  }

  const resource = await resourceRepo.findById(updated?.resourceId || session.resourceId);

  return res.json({
    success: true,
    session: serializeSessionForPublic(updated, {
      viewerPid: decodedPlayer.pid,
      selfCompletedPid: decodedPlayer.pid,
    }),
    resource: resource
      ? toPublicResource(resource, {
          includeAnswerKey: false,
          revealedQuestionIndex: -1,
        })
      : undefined,
    report,
    assignment: completedAssignment,
  });
});

// POST /api/sessions/:code/join (Issues signed playerToken carrying { code, pid })
router.post('/:code/join', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (session.selfPlay) {
    return res.status(403).json({ error: 'Cannot join another user solo self-play session' });
  }
  if (session.status === 'completed') {
    return res.status(409).json({
      error: 'Session has already ended and is no longer accepting new participants',
    });
  }

  // Identify authenticated user optionally from Bearer token
  let userId = null;
  const authHeader = req.headers['authorization'];
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const decoded = verifyTokenValue(authHeader.split(' ')[1]);
      userId = decoded?.id || null;
    } catch {}
  }

  const { name, avatar, email } = req.body || {};
  const cleanName = String(name || '').trim().slice(0, 60);
  if (!cleanName) {
    return res.status(400).json({ error: 'Display name is required to join a session' });
  }
  const participantId = `p_${nanoid(7)}`;

  const participant = {
    id: participantId,
    userId,
    name: cleanName,
    avatar: avatar || '🚀',
    email: email || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@campus.edu`,
    score: 0,
    streak: 0,
    accuracyPercent: 0,
    currentQuestionIndex: session.currentQuestionIndex,
    answers: {},
    isFinished: false,
    ready: true,
    joinedAt: new Date().toISOString(),
  };

  // Atomic per-participant $set so concurrent joins never overwrite each other
  const updatedSession = await sessionRepo.upsertParticipant(clean, participantId, participant);
  if (!updatedSession) return res.status(404).json({ error: 'Session not found' });

  const playerToken = generatePlayerToken({ code: clean, pid: participantId, userId });
  await emitSessionViews(req, updatedSession);

  return res.json({
    success: true,
    playerToken,
    participantId,
    participant: toPublicParticipant(participant, { includeAnswers: false, includeScore: false }),
    session: serializeSessionForPublic(updatedSession, { viewerPid: participantId }),
  });
});

// POST /api/sessions/:code/answer (Strict playerToken verification + atomic per-player write)
router.post('/:code/answer', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const rawPlayerToken =
    req.headers['x-player-token'] ||
    req.body.playerToken ||
    (req.headers['authorization']?.startsWith('Bearer ') ? req.headers['authorization'].split(' ')[1] : null);

  if (!rawPlayerToken) {
    return res.status(401).json({
      error: 'Player Token Required',
      message: 'Join the session to obtain a valid playerToken before submitting answers.',
    });
  }

  let decodedPlayer;
  try {
    decodedPlayer = verifyPlayerToken(rawPlayerToken);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired playerToken' });
  }

  if (decodedPlayer.code !== clean) {
    return res.status(403).json({ error: 'playerToken does not match this session code' });
  }

  // Reject explicit attempt to spoof another participantId
  if (req.body.participantId && req.body.participantId !== decodedPlayer.pid) {
    return res.status(403).json({
      error: 'Participant Spoofing Rejected',
      message: 'You cannot submit answers for another participantId.',
    });
  }

  const pid = decodedPlayer.pid;
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });

  if (session.status !== 'in_progress') {
    return res.status(409).json({
      error: session.status === 'completed' ? 'Session has ended' : 'Session has not started yet',
    });
  }

  if (session.isPaused) {
    return res.status(409).json({
      error: 'Session is paused by instructor',
    });
  }

  const participant = session.participants?.[pid];
  if (!participant) return res.status(404).json({ error: 'Participant not in session' });

  const {
    questionId,
    selectedOptionIds = [],
    textAnswer = '',
    orderedIds = [],
    matchingPairs = {},
    categoryAssignments = {},
    response,
    timeSpentSeconds = 10,
  } = req.body;
  if (!questionId) return res.status(400).json({ error: 'questionId is required' });

  if (participant.answers?.[questionId]) {
    return res.status(409).json({ error: 'Answer already submitted for this question' });
  }

  const resource = await resourceRepo.findById(session.resourceId);
  const questions = resource?.questions || [];
  const question = questions.find((q) => q.id === questionId);
  if (!question) return res.status(404).json({ error: 'Question not found in session resource' });

  if (session.mode === 'live_instructor') {
    const activeQ = questions[session.currentQuestionIndex || 0];
    if (activeQ && activeQ.id !== questionId) {
      return res.status(409).json({ error: 'Question is not the currently active instructor item' });
    }
  }

  const accommodations = participant.userId
    ? await accommodationRepo.findByUserId(participant.userId)
    : null;
  const submissionPayload = {
    ...req.body,
    selectedOptionIds,
    textAnswer,
    orderedIds,
    matchingPairs,
    categoryAssignments,
    response,
  };

  const graded = gradeQuestionResponse(
    question,
    submissionPayload,
    { timeSpentSeconds, accommodations }
  );

  const answerRecord = {
    questionId,
    selectedOptionIds,
    textAnswer,
    orderedIds,
    matchingPairs,
    categoryAssignments,
    response: response || undefined,
    isCorrect: graded.correct,
    credit: graded.credit,
    pointsEarned: graded.pointsEarned,
    needsManualGrading: graded.needsManualGrading,
    timeSpentSeconds: Number(timeSpentSeconds) || 10,
  };

  const priorAnswers = participant.answers || {};
  const priorCorrect = Object.values(priorAnswers).filter((a) => a.isCorrect).length;
  const answeredCount = Object.keys(priorAnswers).length + 1;
  const correctCount = priorCorrect + (graded.correct ? 1 : 0);
  const nextStreak = graded.correct ? (participant.streak || 0) + 1 : 0;
  const nextAccuracyPercent = Math.round((correctCount / answeredCount) * 100);
  const isFinished = answeredCount >= (questions.length || 1);

  const updatedSession = await sessionRepo.recordParticipantAnswer(
    clean,
    pid,
    questionId,
    answerRecord,
    {
      pointsEarned: graded.pointsEarned,
      nextStreak,
      nextAccuracyPercent,
      isFinished,
    }
  );

  if (!updatedSession) {
    return res.status(409).json({ error: 'Answer already submitted or session no longer active' });
  }

  await emitSessionViews(req, updatedSession);

  // While attempting any test, return ONLY a neutral recorded confirmation — hide score, correctness, and exact answers until full submission.
  return res.json({
    success: true,
    recorded: true,
    needsManualGrading: graded.needsManualGrading,
    answeredCount,
    totalQuestions: questions.length || 1,
    participant: toPublicParticipant(updatedSession.participants?.[pid], {
      includeAnswers: false,
      includeScore: false,
    }),
    session: serializeSessionForPublic(updatedSession, { viewerPid: pid }),
  });
});

// POST /api/sessions/:code/start (Permission: session.host + tenant scope)
router.post('/:code/start', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!canAccess(req.scope, session, 'session')) {
    return res.status(403).json({ error: 'Forbidden: Session outside your tenant scope' });
  }

  const resource = await resourceRepo.findById(session.resourceId);
  const updated = await sessionRepo.updateFields(clean, {
    status: 'in_progress',
    currentQuestionIndex: 0,
    showQuestionAnswers: false,
    showLeaderboard: false,
    startedAt: session.startedAt || new Date().toISOString(),
    ...buildQuestionStartFields(session, resource?.questions?.[0]),
  });
  await emitSessionViews(req, updated);
  return res.json({ success: true, session: updated });
});

// POST /api/sessions/:code/advance (Permission: session.host + tenant scope)
router.post('/:code/advance', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!canAccess(req.scope, session, 'session')) {
    return res.status(403).json({ error: 'Forbidden: Session outside your tenant scope' });
  }

  const nextIndex = session.status === 'waiting' ? 0 : (session.currentQuestionIndex || 0) + 1;
  const resource = await resourceRepo.findById(session.resourceId);
  const updated = await sessionRepo.updateFields(clean, {
    status: 'in_progress',
    currentQuestionIndex: nextIndex,
    showQuestionAnswers: false,
    showLeaderboard: false,
    ...buildQuestionStartFields(session, resource?.questions?.[nextIndex]),
  });

  await emitSessionViews(req, updated);
  return res.json({ success: true, session: updated });
});

// POST /api/sessions/:code/pause (Permission: session.host + tenant scope)
router.post('/:code/pause', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!canAccess(req.scope, session, 'session')) {
    return res.status(403).json({ error: 'Forbidden: Session outside your tenant scope' });
  }
  if (session.status !== 'in_progress') {
    return res.status(409).json({ error: 'Session must be in progress to pause or resume' });
  }

  const resource = await resourceRepo.findById(session.resourceId);
  const activeQ = resource?.questions?.[session.currentQuestionIndex || 0];
  const updates = buildPauseToggleFields(session, activeQ, req.body?.remainingSeconds);
  const updated = await sessionRepo.updateFields(clean, updates);

  await emitSessionViews(req, updated);
  return res.json({ success: true, session: updated });
});

// POST /api/sessions/:code/reveal (Permission: session.host + tenant scope)
router.post('/:code/reveal', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!canAccess(req.scope, session, 'session')) {
    return res.status(403).json({ error: 'Forbidden: Session outside your tenant scope' });
  }

  const updated = await sessionRepo.updateFields(clean, {
    showQuestionAnswers: !session.showQuestionAnswers,
  });
  await emitSessionViews(req, updated);
  return res.json({ success: true, session: updated });
});

// POST /api/sessions/:code/end (Permission: session.host -> builds real Attempt + Report docs)
router.post('/:code/end', authenticateToken, requirePermission('session.host'), async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = await sessionRepo.findByCodeOrId(clean);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  if (!canAccess(req.scope, session, 'session')) {
    return res.status(403).json({ error: 'Forbidden: Session outside your tenant scope' });
  }

  const updated = await sessionRepo.updateFields(clean, {
    status: 'completed',
    isPaused: false,
    pausedAt: null,
    endedAt: new Date().toISOString(),
  });

  const report = await reportService.buildFromSession(updated);
  await emitSessionViews(req, updated, { name: 'session:ended', payload: { report } });
  return res.json({ success: true, session: updated, report });
});

export default router;

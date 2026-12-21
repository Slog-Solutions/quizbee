import { verifyTokenValue, verifyPlayerToken } from '../middleware/auth.js';
import { sessionRepo } from '../repositories/sessionRepo.js';
import { resourceRepo } from '../repositories/resourceRepo.js';
import { accommodationRepo } from '../repositories/accommodationRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { reportService } from '../services/reportService.js';
import { gradeQuestionResponse } from '../grading/index.js';
import { toPublicResource, toPublicParticipant } from '../serializers/resource.js';
import { canAccess, resolveScope, getUserPermissions } from '../auth/rbac.js';
import { buildQuestionStartFields, buildPauseToggleFields } from '../../shared/sessionTimer.ts';

const buildHostView = (session, resource) => ({
  ...session,
  participants: session.participants || {},
  resource: resource ? toPublicResource(resource, { includeAnswerKey: true }) : null,
});

const buildPlayerView = (session, resource, pid, accommodations = null) => {
  const isCompleted = session.status === 'completed';
  const sanitizedParticipants = {};
  for (const [id, p] of Object.entries(session.participants || {})) {
    const isFinishedSelf = Boolean(
      id === pid && (isCompleted || (session.mode === 'async_assignment' && Boolean(p?.asyncSubmitted)))
    );
    sanitizedParticipants[id] = toPublicParticipant(p, {
      includeAnswers: isFinishedSelf,
      includeScore: isCompleted || isFinishedSelf,
    });
  }

  return {
    ...session,
    accommodations: accommodations || undefined,
    participants: sanitizedParticipants,
    resource: resource
      ? toPublicResource(resource, {
          includeAnswerKey: false,
          revealedQuestionIndex: session.showQuestionAnswers
            ? session.currentQuestionIndex
            : -1,
          accommodations,
        })
      : null,
  };
};

const verifyHostSocket = async (socket, session) => {
  const userId = socket?.user?.id || socket?.data?.user?.id;
  if (!userId) {
    return { ok: false, error: '403 Forbidden: Host clearance required' };
  }
  const dbUser = await userRepo.findByIdSafe(userId);
  if (
    !dbUser ||
    dbUser.status === 'Suspended' ||
    dbUser.approvalStatus === 'suspended' ||
    !getUserPermissions(dbUser).includes('session.host')
  ) {
    return { ok: false, error: '403 Forbidden: Host clearance required' };
  }
  const scope = await resolveScope(dbUser);
  if (!canAccess(scope, session, 'session')) {
    return { ok: false, error: '403 Forbidden: Session belongs to another teacher or tenant' };
  }
  return { ok: true, dbUser, scope };
};

const evictHostSocket = (socket, code, message) => {
  if (code) socket.leave(`session:${code}:host`);
  if (socket.userRole === 'host') socket.userRole = null;
  socket.emit('session:error', { error: message });
};

export async function broadcastSessionViews(io, session) {
  const code = session.joinCode;
  const resource = await resourceRepo.findById(session.resourceId);

  const hostRoom = `session:${code}:host`;
  const hostSocketIds = [...(io.sockets.adapter.rooms.get(hostRoom) || [])];
  if (hostSocketIds.length > 0) {
    let hostView = null;
    for (const sid of hostSocketIds) {
      const sock = io.sockets.sockets.get(sid);
      if (!sock) continue;
      const auth = await verifyHostSocket(sock, session);
      if (!auth.ok) {
        evictHostSocket(sock, code, auth.error);
        continue;
      }
      if (!hostView) hostView = buildHostView(session, resource);
      sock.emit('host:state', hostView);
    }
  }

  const accCache = new Map();
  for (const [pid, p] of Object.entries(session.participants || {})) {
    let acc = null;
    if (p?.userId) {
      if (!accCache.has(p.userId)) {
        accCache.set(p.userId, await accommodationRepo.findByUserId(p.userId));
      }
      acc = accCache.get(p.userId);
    }
    const view = buildPlayerView(session, resource, pid, acc);
    io.to(`session:${code}:player:${pid}`).emit('player:state', view);
  }
}

export const initSessionSocket = (io) => {
  io.use((socket, next) => {
    const { token, playerToken } = socket.handshake.auth || {};
    if (token) {
      try {
        const decoded = verifyTokenValue(token);
        if (decoded?.type !== 'player') {
          socket.user = decoded;
          socket.data.user = decoded;
        }
      } catch {
        socket.user = null;
        socket.data.user = null;
      }
    }
    if (playerToken) {
      try {
        socket.playerAuth = verifyPlayerToken(playerToken);
      } catch {
        socket.playerAuth = null;
      }
    }
    next();
  });

  const authorizeHostAction = async (socket, session) => {
    const auth = await verifyHostSocket(socket, session);
    if (!auth.ok) {
      evictHostSocket(socket, session.joinCode, auth.error);
      return null;
    }
    return { dbUser: auth.dbUser, scope: auth.scope };
  };

  const safeHandler = (socket, handlerName, fn) => async (...args) => {
    try {
      await fn(...args);
    } catch (err) {
      console.error(`[Socket:${handlerName}] error:`, err);
      socket.emit('session:error', {
        error: err?.expose ? err.message : 'Session action failed. Please try again.',
      });
    }
  };

  io.on('connection', (socket) => {
    socket.on(
      'join-session',
      safeHandler(socket, 'join-session', async ({ sessionCode, playerToken, role } = {}) => {
      const code = String(sessionCode || '').toUpperCase().trim();
      if (!code) return;

      if (playerToken) {
        try {
          socket.playerAuth = verifyPlayerToken(playerToken);
        } catch {
          socket.playerAuth = null;
        }
      }

      const session = await sessionRepo.findByCodeOrId(code);
      if (!session) {
        return socket.emit('session:error', { error: 'Session not found' });
      }

      const resource = await resourceRepo.findById(session.resourceId);
      socket.sessionCode = code;

      if (role === 'host') {
        const auth = await authorizeHostAction(socket, session);
        if (!auth) return;
        socket.userRole = 'host';
        socket.join(`session:${code}:host`);
        return socket.emit('host:state', buildHostView(session, resource));
      }

      const pid = socket.playerAuth?.code === code ? socket.playerAuth.pid : null;
      if (!pid || !session.participants?.[pid]) {
        return socket.emit('session:error', { error: '401 Unauthorized: Valid playerToken required' });
      }

      socket.userRole = 'player';
      socket.pid = pid;
      socket.join(`session:${code}:player:${pid}`);
      await broadcastSessionViews(io, session);
    }));

    socket.on(
      'start-session',
      safeHandler(socket, 'start-session', async ({ sessionCode } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;

        const resource = await resourceRepo.findById(session.resourceId);
        const updated = await sessionRepo.updateFields(code, {
          status: 'in_progress',
          currentQuestionIndex: 0,
          showQuestionAnswers: false,
          showLeaderboard: false,
          startedAt: session.startedAt || new Date().toISOString(),
          ...buildQuestionStartFields(session, resource?.questions?.[0]),
        });
        if (updated) await broadcastSessionViews(io, updated);
      })
    );

    socket.on(
      'submit-answer',
      safeHandler(socket, 'submit-answer', async (payload = {}) => {
      const code = String(payload.sessionCode || socket.sessionCode || '').toUpperCase().trim();

      if (payload.playerToken) {
        try {
          socket.playerAuth = verifyPlayerToken(payload.playerToken);
        } catch {
          return socket.emit('session:error', { error: 'Invalid playerToken' });
        }
      }

      if (!socket.playerAuth || socket.playerAuth.code !== code) {
        return socket.emit('session:error', { error: '401 Unauthorized: Missing playerToken' });
      }

      if (payload.participantId && payload.participantId !== socket.playerAuth.pid) {
        return socket.emit('session:error', { error: '403 Forbidden: Spoofed participantId rejected' });
      }

      const pid = socket.playerAuth.pid;
      const session = await sessionRepo.findByCodeOrId(code);
      if (!session || !session.participants?.[pid]) return;

      if (session.status !== 'in_progress') {
        return socket.emit('session:error', {
          error:
            session.status === 'completed'
              ? '409 Conflict: Session has ended'
              : '409 Conflict: Session has not started yet',
        });
      }

      if (session.isPaused) {
        return socket.emit('session:error', {
          error: '409 Conflict: Session is paused by instructor',
        });
      }

      const player = session.participants[pid];
      const {
        questionId,
        selectedOptionIds = [],
        textAnswer = '',
        orderedIds = [],
        matchingPairs = {},
        categoryAssignments = {},
        timeSpentSeconds = 10,
      } = payload;
      if (!questionId || player.answers?.[questionId]) return;

      const resource = await resourceRepo.findById(session.resourceId);
      const questions = resource?.questions || [];
      const question = questions.find((q) => q.id === questionId);
      if (!question) return;

      if (session.mode === 'live_instructor') {
        const activeQ = questions[session.currentQuestionIndex || 0];
        if (activeQ && activeQ.id !== questionId) {
          return socket.emit('session:error', {
            error: '409 Conflict: Question is not currently active',
          });
        }
      }

      const accommodations = player.userId
        ? await accommodationRepo.findByUserId(player.userId)
        : null;
      const graded = gradeQuestionResponse(
        question,
        payload,
        { timeSpentSeconds, accommodations }
      );

      const answerRecord = {
        questionId,
        selectedOptionIds,
        textAnswer,
        orderedIds,
        matchingPairs,
        categoryAssignments,
        response: payload.response || undefined,
        isCorrect: graded.correct,
        credit: graded.credit,
        pointsEarned: graded.pointsEarned,
        needsManualGrading: graded.needsManualGrading,
        timeSpentSeconds: Number(timeSpentSeconds) || 10,
      };

      const priorAnswers = player.answers || {};
      const priorCorrect = Object.values(priorAnswers).filter((a) => a.isCorrect).length;
      const answeredCount = Object.keys(priorAnswers).length + 1;
      const correctCount = priorCorrect + (graded.correct ? 1 : 0);
      const nextStreak = graded.correct ? (player.streak || 0) + 1 : 0;
      const nextAccuracyPercent = Math.round((correctCount / answeredCount) * 100);
      const isFinished = answeredCount >= (questions.length || 1);

      const updated = await sessionRepo.recordParticipantAnswer(
        code,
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
      if (!updated) return;

      socket.emit('answer:result', {
        questionId,
        recorded: true,
        needsManualGrading: graded.needsManualGrading,
        answeredCount,
        totalQuestions: questions.length || 1,
      });

      await broadcastSessionViews(io, updated);
    }));

    socket.on(
      'reveal-answers',
      safeHandler(socket, 'reveal-answers', async ({ sessionCode } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;

        const updated = await sessionRepo.updateFields(code, {
          showQuestionAnswers: !session.showQuestionAnswers,
        });
        if (updated) await broadcastSessionViews(io, updated);
      })
    );

    socket.on(
      'show-leaderboard',
      safeHandler(socket, 'show-leaderboard', async ({ sessionCode } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;

        const updated = await sessionRepo.updateFields(code, {
          showLeaderboard: !session.showLeaderboard,
        });
        if (updated) await broadcastSessionViews(io, updated);
      })
    );

    socket.on(
      'advance-question',
      safeHandler(socket, 'advance-question', async ({ sessionCode } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;

        const nextIndex = session.status === 'waiting' ? 0 : (session.currentQuestionIndex || 0) + 1;
        const resource = await resourceRepo.findById(session.resourceId);
        const updated = await sessionRepo.updateFields(code, {
          status: 'in_progress',
          currentQuestionIndex: nextIndex,
          showQuestionAnswers: false,
          showLeaderboard: false,
          ...buildQuestionStartFields(session, resource?.questions?.[nextIndex]),
        });
        if (updated) await broadcastSessionViews(io, updated);
      })
    );

    socket.on(
      'pause-session',
      safeHandler(socket, 'pause-session', async ({ sessionCode, remainingSeconds } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;
        if (session.status !== 'in_progress') {
          return socket.emit('session:error', { error: '409 Conflict: Session is not active' });
        }

        const resource = await resourceRepo.findById(session.resourceId);
        const activeQ = resource?.questions?.[session.currentQuestionIndex || 0];
        const updates = buildPauseToggleFields(session, activeQ, remainingSeconds);
        const updated = await sessionRepo.updateFields(code, updates);
        if (updated) await broadcastSessionViews(io, updated);
      })
    );

    socket.on(
      'end-session',
      safeHandler(socket, 'end-session', async ({ sessionCode } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        const session = await sessionRepo.findByCodeOrId(code);
        if (!session) return socket.emit('session:error', { error: 'Session not found' });
        if (!(await authorizeHostAction(socket, session))) return;

        const updated = await sessionRepo.updateFields(code, {
          status: 'completed',
          isPaused: false,
          pausedAt: null,
          endedAt: new Date().toISOString(),
        });
        if (!updated) return;

        const report = await reportService.buildFromSession(updated);
        await broadcastSessionViews(io, updated);
        io.to(`session:${code}:host`).emit('session:ended', { report });
      })
    );

    socket.on(
      'player-activity',
      safeHandler(socket, 'player-activity', async ({ sessionCode, playerToken, questionId, active = true } = {}) => {
        const code = String(sessionCode || socket.sessionCode || '').toUpperCase().trim();
        if (!code || !questionId) return;

        if (playerToken && (!socket.playerAuth || socket.playerAuth.code !== code)) {
          try {
            socket.playerAuth = verifyPlayerToken(playerToken);
          } catch {
            return;
          }
        }

        const pid = socket.playerAuth?.code === code ? socket.playerAuth.pid : null;
        if (!pid) return;

        io.to(`session:${code}:host`).emit('host:player-activity', {
          sessionCode: code,
          participantId: pid,
          questionId: String(questionId),
          active: Boolean(active),
        });
      })
    );
  });
};

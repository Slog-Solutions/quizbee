import { verifyTokenValue } from '../middleware/auth.js';
import { liveSessions, gradeAnswer } from '../utils/sessionStore.js';

export const initSessionSocket = (io) => {
  // Verify JWT if provided in socket handshake auth
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        socket.user = verifyTokenValue(token);
      } catch {
        socket.user = null;
      }
    }
    next();
  });

  const isHostAuthorized = (socket) => {
    return socket.user && (socket.user.role === 'admin' || socket.user.role === 'trainer');
  };

  io.on('connection', (socket) => {
    console.log(`\x1b[35m[Socket.io]\x1b[0m Client connected: ${socket.id}`);

    // Join room for a session code
    socket.on('join-session', ({ sessionCode, participant, role }) => {
      const code = (sessionCode || '').toUpperCase().trim();
      if (!code) return;
      const room = `session:${code}`;
      socket.join(room);
      socket.sessionCode = code;
      socket.participantId = participant?.id;
      socket.userRole = role === 'host' && isHostAuthorized(socket) ? 'host' : 'learner';

      const session = liveSessions[code];
      if (!session) {
        socket.emit('session-error', { error: 'Session not found' });
        return;
      }

      if (!session.participants || Array.isArray(session.participants)) {
        session.participants = {};
      }

      // If participant is joining as learner, register/update in unified participants map
      if (socket.userRole === 'learner' && participant?.id) {
        const existing = session.participants[participant.id];
        if (existing) {
          existing.ready = true;
          existing.socketId = socket.id;
        } else {
          session.participants[participant.id] = {
            id: participant.id,
            name: String(participant.name || 'Participant').slice(0, 60),
            avatar: participant.avatar || '🐝',
            score: 0,
            streak: 0,
            accuracyPercent: 0,
            currentQuestionIndex: session.currentQuestionIndex,
            answers: {},
            isFinished: false,
            ready: true,
            socketId: socket.id,
            joinedAt: new Date().toISOString(),
          };
        }
      }

      io.to(room).emit('session-updated', session);
    });

    // Host starts session (RBAC enforced)
    socket.on('start-session', ({ sessionCode }) => {
      if (!isHostAuthorized(socket)) {
        return socket.emit('session-error', { error: '403 Forbidden: Host clearance required' });
      }
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session) return;

      session.status = 'in_progress';
      session.currentQuestionIndex = 0;
      session.showQuestionAnswers = false;
      session.showLeaderboard = false;
      session.startedAt = new Date().toISOString();

      io.to(`session:${code}`).emit('session-updated', session);
    });

    // Learner submits answer (server-side graded)
    socket.on('submit-answer', ({ sessionCode, participantId, questionId, selectedOptionIds = [], textAnswer = '', timeSpentSeconds = 10 }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session || !session.participants) return;

      const player = session.participants[participantId];
      if (!player || player.answers?.[questionId]) return;

      const graded = gradeAnswer(session.resourceId, questionId, selectedOptionIds, textAnswer, timeSpentSeconds);

      player.answers = player.answers || {};
      player.answers[questionId] = {
        questionId,
        selectedOptionIds,
        textAnswer,
        isCorrect: graded.isCorrect,
        pointsEarned: graded.pointsEarned,
        timeSpentSeconds: Number(timeSpentSeconds) || 10,
      };

      player.score += graded.pointsEarned;
      player.streak = graded.isCorrect ? (player.streak || 0) + 1 : 0;

      const answeredCount = Object.keys(player.answers).length;
      const correctCount = Object.values(player.answers).filter((a) => a.isCorrect).length;
      player.accuracyPercent = Math.round((correctCount / answeredCount) * 100);

      io.to(`session:${code}`).emit('session-updated', session);
    });

    // Host reveals answers (RBAC enforced)
    socket.on('reveal-answers', ({ sessionCode }) => {
      if (!isHostAuthorized(socket)) {
        return socket.emit('session-error', { error: '403 Forbidden: Host clearance required' });
      }
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session) return;

      session.showQuestionAnswers = !session.showQuestionAnswers;
      io.to(`session:${code}`).emit('session-updated', session);
    });

    // Host toggles leaderboard (RBAC enforced)
    socket.on('show-leaderboard', ({ sessionCode }) => {
      if (!isHostAuthorized(socket)) {
        return socket.emit('session-error', { error: '403 Forbidden: Host clearance required' });
      }
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session) return;

      session.showLeaderboard = !session.showLeaderboard;
      io.to(`session:${code}`).emit('session-updated', session);
    });

    // Host advances to next question (RBAC enforced)
    socket.on('advance-question', ({ sessionCode }) => {
      if (!isHostAuthorized(socket)) {
        return socket.emit('session-error', { error: '403 Forbidden: Host clearance required' });
      }
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session) return;

      session.status = 'in_progress';
      session.currentQuestionIndex += 1;
      session.showQuestionAnswers = false;
      session.showLeaderboard = false;

      io.to(`session:${code}`).emit('session-updated', session);
    });

    // Host ends session (RBAC enforced)
    socket.on('end-session', ({ sessionCode }) => {
      if (!isHostAuthorized(socket)) {
        return socket.emit('session-error', { error: '403 Forbidden: Host clearance required' });
      }
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const session = liveSessions[code];
      if (!session) return;

      session.status = 'completed';
      session.endedAt = new Date().toISOString();

      io.to(`session:${code}`).emit('session-updated', session);
      io.to(`session:${code}`).emit('session-ended', { session });
    });

    socket.on('disconnect', () => {
      console.log(`\x1b[90m[Socket.io]\x1b[0m Client disconnected: ${socket.id}`);
    });
  });
};

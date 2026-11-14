import { SEED_SESSIONS, SEED_RESOURCES } from '../data/seedData.js';

// Live session state memory for lightning fast socket event routing
const liveSessions = { ...SEED_SESSIONS };

export const initSessionSocket = (io) => {
  io.on('connection', (socket) => {
    console.log(`\x1b[35m[Socket.io]\x1b[0m Client connected: ${socket.id}`);

    // Join room for a session code
    socket.on('join-session', ({ sessionCode, participant, role }) => {
      const code = (sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      socket.join(room);
      socket.sessionCode = code;
      socket.participant = participant;
      socket.userRole = role || 'learner';

      console.log(`\x1b[36m[Socket.io]\x1b[0m ${participant?.name || 'Anonymous'} joined room ${room} as ${role || 'learner'}`);

      // Retrieve or initialize session state
      let session = liveSessions[code];
      if (!session) {
        session = {
          id: 'sess_' + Math.random().toString(36).substring(2, 8),
          joinCode: code,
          resourceId: 'res_sec_2026',
          resourceTitle: 'Corporate Cybersecurity & SOC 2 Assessment',
          resourceType: 'quiz',
          hostId: 'usr_admin_1',
          hostName: 'Sarah Jenkins',
          mode: 'live_instructor',
          status: 'waiting',
          currentQuestionIndex: 0,
          showQuestionAnswers: false,
          showLeaderboard: false,
          participants: [],
        };
        liveSessions[code] = session;
      }

      // If participant is a learner, add to participants list if not present
      if (role === 'learner' && participant) {
        const existingIdx = session.participants.findIndex((p) => p.id === participant.id || p.name === participant.name);
        if (existingIdx >= 0) {
          session.participants[existingIdx].status = 'active';
          session.participants[existingIdx].socketId = socket.id;
        } else {
          session.participants.push({
            id: participant.id || `p_${Date.now()}`,
            name: participant.name,
            avatar: participant.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
            score: 0,
            streak: 0,
            correctCount: 0,
            incorrectCount: 0,
            totalAnswerTimeMs: 0,
            status: 'active',
            socketId: socket.id,
            joinedAt: new Date().toISOString(),
          });
        }
      }

      // Notify the room of updated participant list and session state
      io.to(room).emit('session-updated', session);
      io.to(room).emit('player-joined', {
        participant,
        totalParticipants: session.participants.length,
        participants: session.participants,
      });
    });

    // Host starts session
    socket.on('start-session', ({ sessionCode }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      session.status = 'in_progress';
      session.currentQuestionIndex = 0;
      session.showQuestionAnswers = false;
      session.showLeaderboard = false;
      session.startedAt = new Date().toISOString();

      io.to(room).emit('session-started', {
        session,
        currentQuestionIndex: 0,
      });
      io.to(room).emit('session-updated', session);
      console.log(`\x1b[32m[Socket.io]\x1b[0m Session ${code} started by host`);
    });

    // Learner submits answer
    socket.on('submit-answer', ({ sessionCode, participantId, questionIndex, answerIndex, timeTakenMs, isCorrect, pointsEarned }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      const player = session.participants.find((p) => p.id === participantId);
      if (player) {
        if (isCorrect) {
          player.score += pointsEarned || 1000;
          player.streak = (player.streak || 0) + 1;
          player.correctCount = (player.correctCount || 0) + 1;
        } else {
          player.streak = 0;
          player.incorrectCount = (player.incorrectCount || 0) + 1;
        }
        player.totalAnswerTimeMs = (player.totalAnswerTimeMs || 0) + (timeTakenMs || 0);

        // Sort leaderboard dynamically by score descending
        session.participants.sort((a, b) => b.score - a.score);

        // Notify room
        io.to(room).emit('answer-recorded', {
          participantId,
          isCorrect,
          score: player.score,
          streak: player.streak,
          participants: session.participants,
        });
      }
    });

    // Host reveals answers / explanations
    socket.on('reveal-answers', ({ sessionCode, questionIndex }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      session.showQuestionAnswers = true;
      io.to(room).emit('answers-revealed', {
        questionIndex: questionIndex ?? session.currentQuestionIndex,
        session,
      });
    });

    // Host toggles or shows leaderboard
    socket.on('show-leaderboard', ({ sessionCode, show }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      session.showLeaderboard = show !== undefined ? show : true;
      session.participants.sort((a, b) => b.score - a.score);

      io.to(room).emit('leaderboard-updated', {
        leaderboard: session.participants.slice(0, 10),
        session,
      });
    });

    // Host advances to next question
    socket.on('advance-question', ({ sessionCode, nextIndex }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      session.currentQuestionIndex = nextIndex;
      session.showQuestionAnswers = false;
      session.showLeaderboard = false;

      io.to(room).emit('question-advanced', {
        questionIndex: nextIndex,
        session,
      });
    });

    // Host ends session
    socket.on('end-session', ({ sessionCode }) => {
      const code = (sessionCode || socket.sessionCode || '').toUpperCase().trim();
      const room = `session:${code}`;
      const session = liveSessions[code];
      if (!session) return;

      session.status = 'completed';
      session.completedAt = new Date().toISOString();
      session.participants.sort((a, b) => b.score - a.score);

      const podium = session.participants.slice(0, 3);

      io.to(room).emit('session-ended', {
        session,
        podium,
        finalLeaderboard: session.participants,
      });
      console.log(`\x1b[33m[Socket.io]\x1b[0m Session ${code} completed`);
    });

    // Handle participant disconnect
    socket.on('disconnect', () => {
      console.log(`\x1b[90m[Socket.io]\x1b[0m Client disconnected: ${socket.id}`);
      if (socket.sessionCode && socket.participant) {
        const session = liveSessions[socket.sessionCode];
        if (session) {
          const player = session.participants.find((p) => p.socketId === socket.id);
          if (player) {
            player.status = 'disconnected';
            io.to(`session:${socket.sessionCode}`).emit('player-left', {
              participantId: player.id,
              name: player.name,
              totalParticipants: session.participants.filter((p) => p.status === 'active').length,
            });
          }
        }
      }
    });
  });
};


import express from 'express';
import { Session } from '../models/Session.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';
import { liveSessions, gradeAnswer } from '../utils/sessionStore.js';

const router = express.Router();

const generateJoinCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// GET /api/sessions (RBAC: Admin, Trainer, Manager)
router.get('/', authenticateToken, requireRoles('admin', 'trainer', 'manager'), (req, res) => {
  return res.json(Object.values(liveSessions));
});

// GET /api/sessions/:code (Public participant lookup by join code)
router.get('/:code', (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean] || Object.values(liveSessions).find((s) => s.id === req.params.code);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  return res.json(session);
});

// POST /api/sessions (Create session - RBAC: Admin & Trainer only)
router.post('/', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const { resourceId, mode, settings, resourceTitle, resourceType } = req.body;
  const joinCode = generateJoinCode();

  const newSession = {
    id: 'sess_' + Math.random().toString(36).substring(2, 9),
    joinCode,
    resourceId: resourceId || 'res_sec_2026',
    resourceTitle: resourceTitle || 'SOC 2 Type II Cybersecurity Fundamentals',
    resourceType: resourceType || 'quiz',
    hostId: req.user.id,
    hostName: req.user.name,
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
    createdAt: new Date().toISOString(),
  };

  liveSessions[joinCode] = newSession;

  if (getDbStatus()) {
    try {
      await Session.create(newSession);
    } catch {}
  }

  return res.status(201).json(newSession);
});

// POST /api/sessions/:code/join (Participant join via PIN)
router.post('/:code/join', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const { name, avatar, email } = req.body;
  const participantId = 'p_' + Math.random().toString(36).substring(2, 9);

  const participant = {
    id: participantId,
    name: String(name || 'Participant').slice(0, 60),
    avatar: avatar || '🚀',
    email: email || `${(name || 'user').toLowerCase().replace(/\s+/g, '.')}@acmecloud.internal`,
    score: 0,
    streak: 0,
    accuracyPercent: 0,
    currentQuestionIndex: session.currentQuestionIndex,
    answers: {},
    isFinished: false,
    ready: true,
    joinedAt: new Date().toISOString(),
  };

  session.participants[participantId] = participant;

  if (getDbStatus()) {
    try {
      await Session.findOneAndUpdate({ joinCode: clean }, { participants: session.participants });
    } catch {}
  }

  return res.json({ success: true, session, participantId, participant });
});

// POST /api/sessions/:code/answer (Server-side graded answer submission)
router.post('/:code/answer', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const { participantId, questionId, selectedOptionIds = [], textAnswer = '', timeSpentSeconds = 10 } = req.body;
  const participant = session.participants[participantId];
  if (!participant) return res.status(404).json({ error: 'Participant not in session' });

  // Prevent duplicate submission for the same question
  if (participant.answers[questionId]) {
    return res.status(409).json({ error: 'Answer already submitted for this question', participant, session });
  }

  const graded = gradeAnswer(session.resourceId, questionId, selectedOptionIds, textAnswer, timeSpentSeconds);

  participant.answers[questionId] = {
    questionId,
    selectedOptionIds,
    textAnswer,
    isCorrect: graded.isCorrect,
    pointsEarned: graded.pointsEarned,
    timeSpentSeconds: Number(timeSpentSeconds) || 10,
  };

  participant.score += graded.pointsEarned;
  if (graded.isCorrect) {
    participant.streak += 1;
  } else {
    participant.streak = 0;
  }

  const answeredCount = Object.keys(participant.answers).length;
  const correctCount = Object.values(participant.answers).filter((a) => a.isCorrect).length;
  participant.accuracyPercent = Math.round((correctCount / answeredCount) * 100);

  return res.json({ success: true, isCorrect: graded.isCorrect, pointsEarned: graded.pointsEarned, participant, session });
});

// POST /api/sessions/:code/advance (RBAC: Admin & Trainer only)
router.post('/:code/advance', authenticateToken, requireRoles('admin', 'trainer'), (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.status = 'in_progress';
  session.currentQuestionIndex += 1;
  session.showQuestionAnswers = false;
  session.showLeaderboard = false;

  return res.json({ success: true, session });
});

// POST /api/sessions/:code/reveal (RBAC: Admin & Trainer only)
router.post('/:code/reveal', authenticateToken, requireRoles('admin', 'trainer'), (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.showQuestionAnswers = !session.showQuestionAnswers;
  return res.json({ success: true, session });
});

// POST /api/sessions/:code/end (RBAC: Admin & Trainer only)
router.post('/:code/end', authenticateToken, requireRoles('admin', 'trainer'), (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = liveSessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.status = 'completed';
  session.endedAt = new Date().toISOString();

  return res.json({ success: true, session });
});

export default router;

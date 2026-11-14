import express from 'express';
import { Session } from '../models/Session.js';
import { Report } from '../models/Report.js';
import { SEED_SESSIONS, SEED_RESOURCES } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';
import { authenticateToken, requireRoles } from '../middleware/auth.js';

const router = express.Router();
let inMemorySessions = { ...SEED_SESSIONS };

const generateJoinCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// GET /api/sessions
router.get('/', (req, res) => {
  return res.json(Object.values(inMemorySessions));
});

// GET /api/sessions/:code
router.get('/:code', (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean] || Object.values(inMemorySessions).find((s) => s.id === req.params.code);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  return res.json(session);
});

// POST /api/sessions (Create session - RBAC: Admin & Trainer only)
router.post('/', authenticateToken, requireRoles('admin', 'trainer'), async (req, res) => {
  const { resourceId, mode, settings, hostId, hostName, resourceTitle } = req.body;
  const joinCode = generateJoinCode();

  const newSession = {
    id: 'sess_' + Math.random().toString(36).substring(2, 9),
    joinCode,
    resourceId: resourceId || 'res_sec_2026',
    resourceTitle: resourceTitle || 'SOC 2 Type II Cybersecurity Fundamentals',
    resourceType: 'quiz',
    hostId: hostId || 'usr_admin_1',
    hostName: hostName || 'Sarah Jenkins',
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

  inMemorySessions[joinCode] = newSession;

  if (getDbStatus()) {
    try {
      await Session.create(newSession);
    } catch {}
  }

  return res.status(201).json(newSession);
});

// POST /api/sessions/:code/join
router.post('/:code/join', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const { name, avatar, email } = req.body;
  const participantId = 'p_' + Math.random().toString(36).substring(2, 9);

  const participant = {
    id: participantId,
    name: name || 'Participant',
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

// POST /api/sessions/:code/answer
router.post('/:code/answer', async (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  const { participantId, questionId, selectedOptionIds, textAnswer, isCorrect, pointsEarned } = req.body;
  const participant = session.participants[participantId];
  if (!participant) return res.status(404).json({ error: 'Participant not in session' });

  participant.answers[questionId] = {
    questionId,
    selectedOptionIds,
    textAnswer,
    isCorrect: Boolean(isCorrect),
    pointsEarned: pointsEarned || 0,
    timeSpentSeconds: 8,
  };

  participant.score += pointsEarned || 0;
  if (isCorrect) {
    participant.streak += 1;
  } else {
    participant.streak = 0;
  }

  const answeredCount = Object.keys(participant.answers).length;
  const correctCount = Object.values(participant.answers).filter((a) => a.isCorrect).length;
  participant.accuracyPercent = Math.round((correctCount / answeredCount) * 100);

  return res.json({ success: true, participant, session });
});

// POST /api/sessions/:code/advance
router.post('/:code/advance', (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.status = 'in_progress';
  session.currentQuestionIndex += 1;
  session.showQuestionAnswers = false;
  session.showLeaderboard = false;

  return res.json({ success: true, session });
});

// POST /api/sessions/:code/reveal
router.post('/:code/reveal', (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.showQuestionAnswers = !session.showQuestionAnswers;
  return res.json({ success: true, session });
});

// POST /api/sessions/:code/end
router.post('/:code/end', (req, res) => {
  const clean = req.params.code.trim().toUpperCase();
  const session = inMemorySessions[clean];
  if (!session) return res.status(404).json({ error: 'Session not found' });

  session.status = 'completed';
  session.endedAt = new Date().toISOString();

  return res.json({ success: true, session });
});

export default router;


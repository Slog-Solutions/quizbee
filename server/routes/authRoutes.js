import express from 'express';
import { User } from '../models/User.js';
import { SEED_USERS } from '../data/seedData.js';
import { getDbStatus } from '../config/db.js';

const router = express.Router();

let inMemoryUsers = [...SEED_USERS];

// GET /api/auth/users
router.get('/users', async (req, res) => {
  if (getDbStatus()) {
    try {
      const users = await User.find();
      return res.json(users);
    } catch {
      // Fallback
    }
  }
  return res.json(inMemoryUsers);
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, role } = req.body;
  const user = inMemoryUsers.find(
    (u) => u.email.toLowerCase() === (email || '').toLowerCase() || (role && u.role === role)
  ) || inMemoryUsers[0];

  return res.json({
    success: true,
    user,
    token: 'jwt_mock_token_' + Math.random().toString(36).substring(2),
  });
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, role, organizationName, department } = req.body;
  const newUser = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    name: name || 'Enterprise User',
    email: email || `user_${Date.now()}@acmecloud.internal`,
    role: role || 'trainer',
    organizationName: organizationName || 'Acme Technologies Inc.',
    organizationId: 'org_acme',
    department: department || 'Operations',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
  };

  inMemoryUsers.push(newUser);

  if (getDbStatus()) {
    try {
      await User.create(newUser);
    } catch {}
  }

  return res.status(201).json({ success: true, user: newUser });
});

export default router;

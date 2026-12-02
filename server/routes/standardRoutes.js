import express from 'express';
import { standardRepo } from '../repositories/standardRepo.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/standards?framework=CCSS&subject=Math&gradeLevel=8
router.get('/', authenticateToken, async (req, res) => {
  const filter = {};
  if (req.query.framework) filter.framework = String(req.query.framework);
  if (req.query.subject) filter.subject = String(req.query.subject);
  if (req.query.gradeLevel) filter.gradeLevel = String(req.query.gradeLevel);

  const items = await standardRepo.findAll(filter);
  return res.json(items);
});

export default router;

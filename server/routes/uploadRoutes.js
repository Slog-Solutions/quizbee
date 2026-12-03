import express from 'express';
import fs from 'fs';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth.js';
import { createUploadAdapter } from '../storage/uploadAdapter.js';

const router = express.Router();
const uploadAdapter = createUploadAdapter();

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'audio/mpeg',
  'audio/mp3',
  'audio/webm',
  'audio/wav',
  'audio/ogg',
  'video/mp4',
  'video/webm',
  'application/pdf',
]);

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported upload file type: ${file.mimetype}`));
    }
  },
});

// POST /api/uploads (Authenticated media upload via storage adapter)
router.post('/', authenticateToken, (req, res) => {
  uploadMiddleware.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Upload validation failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided under field "file"' });
    }

    const stored = await uploadAdapter.putObject({
      originalName: req.file.originalname,
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
    });
    return res.status(201).json({
      success: true,
      ...stored,
    });
  });
});

// GET /api/uploads/:filename (Safe file read without path traversal)
router.get('/:filename', async (req, res) => {
  const safePath =
    typeof uploadAdapter.resolveSafePath === 'function'
      ? uploadAdapter.resolveSafePath(req.params.filename)
      : null;
  if (!safePath) {
    return res.status(400).json({ error: 'Invalid upload filename' });
  }
  if (!fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'Uploaded file not found' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.sendFile(safePath);
});

export default router;

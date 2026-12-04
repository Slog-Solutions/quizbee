import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth.js';
import { createUploadAdapter } from '../storage/uploadAdapter.js';
import { uploadRepo } from '../repositories/uploadRepo.js';
import { userRepo } from '../repositories/userRepo.js';
import { canAccess } from '../auth/rbac.js';

const router = express.Router();
const uploadAdapter = createUploadAdapter();

const MIME_TO_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/webm': '.webm',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'application/pdf': '.pdf',
};

const EXT_TO_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp3': 'audio/mpeg',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
};

const INLINE_MEDIA_MIME = new Set([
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
]);

/**
 * Verifies real magic bytes inside uploaded buffers so attackers cannot smuggle
 * HTML/JS payloads inside fake image/* MIME headers.
 */
export function detectMimeFromBytes(buf, declaredMime = '') {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return null;

  // Reject HTML / XML / SVG / JS scripts regardless of header
  const headText = buf.subarray(0, 64).toString('utf8').trimStart().toLowerCase();
  if (
    headText.startsWith('<!doctype') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script') ||
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml')
  ) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // GIF87a / GIF89a
  const sig6 = buf.subarray(0, 6).toString('ascii');
  if (sig6 === 'GIF87a' || sig6 === 'GIF89a') {
    return 'image/gif';
  }

  // RIFF container -> WEBP or WAVE
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
    const fourcc = buf.subarray(8, 12).toString('ascii');
    if (fourcc === 'WEBP') return 'image/webp';
    if (fourcc === 'WAVE') return 'audio/wav';
  }

  // OggS
  if (buf.subarray(0, 4).toString('ascii') === 'OggS') {
    return 'audio/ogg';
  }

  // PDF: %PDF-
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  // MP3 (ID3 tag or MPEG frame sync)
  if (
    buf.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return 'audio/mpeg';
  }

  // WebM / EBML: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return declaredMime === 'audio/webm' ? 'audio/webm' : 'video/webm';
  }

  // MP4: ftyp box at bytes 4..8
  if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'video/mp4';
  }

  return null;
}

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(MIME_TO_EXT, file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported upload file type: ${file.mimetype}`));
    }
  },
});

const HOURLY_QUOTA = process.env.NODE_ENV === 'test' ? 200 : 30;

// POST /api/uploads (Authenticated, magic-byte verified, extension derived from verified MIME, quota-checked)
router.post('/', authenticateToken, (req, res) => {
  uploadMiddleware.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Upload validation failed' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided under field "file"' });
    }

    const recentCount = await uploadRepo.countRecentByOwner(
      req.user.id,
      new Date(Date.now() - 60 * 60 * 1000)
    );
    if (recentCount >= HOURLY_QUOTA) {
      return res.status(429).json({ error: 'Hourly upload quota exceeded' });
    }

    const verifiedMime = detectMimeFromBytes(req.file.buffer, req.file.mimetype);
    if (!verifiedMime || !Object.prototype.hasOwnProperty.call(MIME_TO_EXT, verifiedMime)) {
      return res.status(400).json({
        error: 'Uploaded file signature does not match an allowed media format',
      });
    }

    // Ensure declared top-level type matches actual magic bytes (e.g. reject text/html spoofed as image/png)
    const declaredPrefix = String(req.file.mimetype || '').split('/')[0];
    const verifiedPrefix = verifiedMime.split('/')[0];
    if (declaredPrefix !== verifiedPrefix) {
      return res.status(400).json({
        error: 'Declared Content-Type does not match actual file signature',
      });
    }

    const extension = MIME_TO_EXT[verifiedMime];
    const stored = await uploadAdapter.putObject({
      buffer: req.file.buffer,
      mimeType: verifiedMime,
      extension,
    });

    const requestedScope = req.body?.scopeType;
    const scopeType =
      req.user.role === 'student' || req.user.role === 'learner'
        ? 'submission'
        : requestedScope === 'private' || requestedScope === 'submission'
        ? requestedScope
        : 'resource';

    await uploadRepo.create({
      filename: stored.filename,
      originalName: String(req.file.originalname || '').slice(0, 120),
      mimeType: verifiedMime,
      size: stored.size,
      ownerId: req.user.id,
      orgId: req.scope.orgId,
      schoolId: req.scope.schoolIds?.[0] || undefined,
      districtId: req.scope.districtId || undefined,
      scopeType,
    });

    return res.status(201).json({
      success: true,
      ...stored,
    });
  });
});

// GET /api/uploads/:filename (Authenticated + owner/tenant ACL + owner-existence check + safe MIME/headers)
router.get('/:filename', authenticateToken, async (req, res) => {
  const filename = String(req.params.filename || '');
  const safePath =
    typeof uploadAdapter.resolveSafePath === 'function'
      ? uploadAdapter.resolveSafePath(filename)
      : null;
  if (!safePath) {
    return res.status(400).json({ error: 'Invalid upload filename' });
  }

  const asset = await uploadRepo.findByFilename(filename);
  if (!asset || !fs.existsSync(safePath)) {
    return res.status(404).json({ error: 'Uploaded file not found' });
  }

  // Revoke access once uploader's account is removed or suspended
  const owner = await userRepo.findByIdSafe(asset.ownerId);
  if (!owner) {
    return res.status(404).json({ error: 'Uploaded file is no longer available' });
  }

  const isOwner = asset.ownerId === req.user.id;
  const isStaff = ['admin', 'trainer', 'manager', 'teacher', 'school_admin', 'district_admin'].includes(
    req.user.role
  );

  if (!isOwner) {
    if (asset.scopeType === 'private') {
      return res.status(403).json({ error: 'Forbidden: Private upload belongs to another user' });
    }
    if (asset.scopeType === 'submission') {
      // Minor/student submissions are visible ONLY to owner or staff within the same tenant/school/district
      if (!isStaff || !canAccess(req.scope, asset, 'collection')) {
        return res.status(403).json({ error: 'Forbidden: Student submission outside your scope' });
      }
    } else if (!canAccess(req.scope, asset, 'collection')) {
      return res.status(403).json({ error: 'Forbidden: Upload belongs to another tenant or school' });
    }
  }

  const ext = path.extname(safePath).toLowerCase();
  const safeContentType = EXT_TO_MIME[ext] || asset.mimeType || 'application/octet-stream';

  res.setHeader('Content-Type', safeContentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  if (!INLINE_MEDIA_MIME.has(safeContentType)) {
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(safePath)}"`);
  }

  return res.sendFile(safePath);
});

export default router;

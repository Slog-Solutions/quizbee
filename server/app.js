import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { getDbStatus } from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import learnerRoutes from './routes/learnerRoutes.js';
import orgRoutes from './routes/orgRoutes.js';
import classRoutes from './routes/classRoutes.js';
import inviteRoutes from './routes/inviteRoutes.js';
import standardRoutes from './routes/standardRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import planRoutes from './routes/planRoutes.js';

export const ALLOWED_ORIGINS = [
  process.env.CLIENT_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'script-src': ["'self'", 'https://checkout.razorpay.com'],
          'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
          'connect-src': ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        },
      },
    })
  );
  app.use(cookieParser());

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || ALLOWED_ORIGINS.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('CORS policy: Origin not allowed'));
        }
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      credentials: true,
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  const isTest = process.env.NODE_ENV === 'test';

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 1000 : 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too Many Requests', message: 'Too many authentication attempts. Please try again later.' },
  });

  const publicLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too Many Requests', message: 'Too many requests. Please try again later.' },
  });

  const uploadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 500 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too Many Requests', message: 'Upload rate limit exceeded. Please try again later.' },
  });

  if (!isTest) {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        if (req.originalUrl.startsWith('/api')) {
          console.log(`\x1b[90m[API]\x1b[0m ${req.method} ${req.originalUrl} \x1b[32m${res.statusCode}\x1b[0m - ${duration}ms`);
        }
      });
      next();
    });
  }

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'online',
      appName: 'Quizbee School & College Learning Platform',
      version: '3.0.0',
      mernStack: {
        mongodb: getDbStatus() ? 'Connected' : 'Disconnected',
        express: '5.3.0',
        react: '19.3.1',
        node: process.version,
      },
      socketIO: 'Active',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/assignments', assignmentRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/courses', courseRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/learn', learnerRoutes);
  app.use('/api/orgs', orgRoutes);
  app.use('/api/classes/code', publicLimiter);
  app.use('/api/classes/join-by-code', publicLimiter);
  app.use('/api/classes', classRoutes);
  app.use('/api/invites', publicLimiter);
  app.use('/api/invites', inviteRoutes);
  app.use('/api/standards', standardRoutes);
  app.use('/api/uploads', uploadLimiter, uploadRoutes);
  app.use('/api/collections', collectionRoutes);
  app.use('/api/plans', planRoutes);

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: 'Endpoint not found',
      requestedUrl: req.originalUrl,
    });
  });

  app.use((err, req, res, next) => {
    if (!isTest) console.error('\x1b[31m[API Error]\x1b[0m', err);
    res.status(err.status || 500).json({
      error: err.status ? err.message : 'Internal Server Error',
      message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    });
  });

  return app;
}

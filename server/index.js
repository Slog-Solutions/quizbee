import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB, getDbStatus } from './config/db.js';

// Import Route Handlers
import authRoutes from './routes/authRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import auditRoutes from './routes/auditRoutes.js';
import managerRoutes from './routes/managerRoutes.js';
import learnerRoutes from './routes/learnerRoutes.js';

// Import Socket Controller
import { initSessionSocket } from './sockets/sessionSocket.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
const ALLOWED_ORIGINS = [CLIENT_URL, 'http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173'];

// Security HTTP headers
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Restricted CORS (no wildcard '*' with credentials)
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

// Rate limiter for authentication endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too Many Requests', message: 'Too many authentication attempts. Please try again later.' },
});

// Request logging in development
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

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    appName: 'Quizbee Corporate Learning & Assessment Platform',
    version: '1.0.0',
    mernStack: {
      mongodb: getDbStatus() ? 'Connected' : 'In-Memory Resilient Store',
      express: '5.3.0',
      react: '19.3.1',
      node: process.version,
    },
    socketIO: 'Active',
    uptime: `${Math.floor(process.uptime())} seconds`,
    timestamp: new Date().toISOString(),
  });
});

// Mount MERN REST API routes
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/manager', managerRoutes);
app.use('/api/learn', learnerRoutes);

// 404 Route handler for unrecognized API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    requestedUrl: req.originalUrl,
    availableEndpoints: [
      '/api/health',
      '/api/auth/login',
      '/api/auth/register',
      '/api/auth/me',
      '/api/resources',
      '/api/courses',
      '/api/groups',
      '/api/sessions',
      '/api/reports',
      '/api/ai/generate',
      '/api/audit',
    ],
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('\x1b[31m[API Error]\x1b[0m', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
});

// Create HTTP server & bind Socket.io
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Initialize Socket.io real-time live learning engine
initSessionSocket(io);

// Start Server and Connect DB
const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`\x1b[1m\x1b[35m
=====================================================
   🐝 QUIZBEE ENTERPRISE MERN BACKEND SERVER
=====================================================
   🚀 API Server running on: http://localhost:${PORT}
   🔌 Socket.io Game Server: ws://localhost:${PORT}
   🩺 Health status check:   http://localhost:${PORT}/api/health
   🌐 Client Web App:        ${CLIENT_URL}
=====================================================\x1b[0m`);
  });
};

startServer();

export { app, server, io };

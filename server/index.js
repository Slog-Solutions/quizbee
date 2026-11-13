import http from 'http';
import express from 'express';
import cors from 'cors';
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

// Import Socket Controller
import { initSessionSocket } from './sockets/sessionSocket.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

// Enable CORS for frontend Vite client & API consumers
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173', '*'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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
app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ai', aiRoutes);

// 404 Route handler for unrecognized API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    requestedUrl: req.originalUrl,
    availableEndpoints: [
      '/api/health',
      '/api/auth/login',
      '/api/auth/me',
      '/api/resources',
      '/api/courses',
      '/api/groups',
      '/api/sessions',
      '/api/reports',
      '/api/reports/csv/:reportId',
      '/api/ai/generate',
    ],
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('\x1b[31m[API Error]\x1b[0m', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
  });
});

// Create HTTP server & bind Socket.io
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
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

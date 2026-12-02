import http from 'http';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import { createApp, ALLOWED_ORIGINS } from './app.js';
import { connectDB } from './config/db.js';
import { initSessionSocket } from './sockets/sessionSocket.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const app = createApp();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

initSessionSocket(io);

const startServer = async () => {
  await connectDB();

  server.listen(PORT, () => {
    console.log(`\x1b[1m\x1b[35m
=====================================================
   🐝 QUIZBEE ENTERPRISE & EDU MERN BACKEND SERVER
=====================================================
   🚀 API Server running on: http://localhost:${PORT}
   🔌 Socket.io Game Server: ws://localhost:${PORT}
   🩺 Health status check:   http://localhost:${PORT}/api/health
   🌐 Client Web App:        ${CLIENT_URL}
=====================================================\x1b[0m`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  process.on('unhandledRejection', (reason) => {
    console.error('[Process] Unhandled Rejection:', reason);
  });
  startServer();
}

export { app, server, io, startServer };

import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { prisma } from './config/db';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { config } from './config/config';
import logger from './config/logger';
import { errorHandler } from './middleware/errorHandler';

// Routes imports
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import chatRoutes from './routes/chat.routes';
import messageRoutes from './routes/message.routes';
import aiRoutes from './routes/ai.routes';
import callRoutes from './routes/call.routes';

import { setupSockets } from './sockets/socket.handler';

const app = express();
const server = http.createServer(app);

// Sockets Setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

setupSockets(io);

// Standard Middlewares
app.use(helmet({
  contentSecurityPolicy: false, // For easier dev setup
}));
app.use(compression());
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Base Health Check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', time: new Date() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/calls', callRoutes);

// Catch-all Error Middleware
app.use(errorHandler);

const startServer = async () => {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL successfully.');

    server.listen(config.port, () => {
      logger.info(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${config.port}`);
    });
  } catch (error) {
    logger.error('Failed to start server due to database connect error: ', error);
    process.exit(1);
  }
};

startServer();
export { app, server, io };

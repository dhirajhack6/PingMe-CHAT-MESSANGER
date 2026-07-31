import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config/config';
import logger from '../config/logger';
import { UserRepository } from '../repositories/UserRepository';
const userRepo = new UserRepository();

export interface AuthenticatedSocket extends Socket {
  userId?: string;
}

export const setupSockets = (io: Server) => {
  // Authentication Middleware for Sockets
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;

      if (!token) {
        return next(new Error('Socket authentication error: Missing token'));
      }

      const decoded = jwt.verify(token as string, config.jwtSecret) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      logger.error('Socket authentication failed:', err);
      next(new Error('Socket authentication error: Invalid token'));
    }
  });

  io.on('connection', async (socket: AuthenticatedSocket) => {
    const userId = socket.userId;
    if (!userId) return;

    logger.info(`Socket connected: ${socket.id} (User: ${userId})`);

    // 1. Sync Presence: Set User to Online
    try {
      await userRepo.updateStatus(userId, 'online');
      socket.broadcast.emit('presence:update', { userId, status: 'online', lastSeen: new Date() });
    } catch (err) {
      logger.error('Error updating presence on connect:', err);
    }

    // 2. Chat Rooms
    socket.on('chat:join', (chatId: string) => {
      socket.join(`chat_${chatId}`);
      logger.debug(`User ${userId} joined room chat_${chatId}`);
    });

    socket.on('chat:leave', (chatId: string) => {
      socket.leave(`chat_${chatId}`);
      logger.debug(`User ${userId} left room chat_${chatId}`);
    });

    // 3. Typing & Recording Indicators
    socket.on('typing:start', (chatId: string) => {
      socket.to(`chat_${chatId}`).emit('typing:start', { chatId, userId });
    });

    socket.on('typing:stop', (chatId: string) => {
      socket.to(`chat_${chatId}`).emit('typing:stop', { chatId, userId });
    });

    socket.on('recording:start', (chatId: string) => {
      socket.to(`chat_${chatId}`).emit('recording:start', { chatId, userId });
    });

    socket.on('recording:stop', (chatId: string) => {
      socket.to(`chat_${chatId}`).emit('recording:stop', { chatId, userId });
    });

    // 4. Presence change (Online, Idle, Busy, Away, Invisible)
    socket.on('presence:change', async (status: 'online' | 'idle' | 'away' | 'busy' | 'invisible') => {
      try {
        await userRepo.updateStatus(userId, status);
        if (status === 'invisible') {
          // Broadcast as offline to others
          socket.broadcast.emit('presence:update', { userId, status: 'offline', lastSeen: new Date() });
        } else {
          socket.broadcast.emit('presence:update', { userId, status, lastSeen: new Date() });
        }
      } catch (err) {
        logger.error('Error changing presence status:', err);
      }
    });

    // 5. Message Events Broadcast (Deliveries sync)
    socket.on('message:send', (payload: { chatId: string; message: any }) => {
      // Broadcast to room
      socket.to(`chat_${payload.chatId}`).emit('message:received', payload.message);
    });

    socket.on('message:edit', (payload: { chatId: string; message: any }) => {
      socket.to(`chat_${payload.chatId}`).emit('message:edited', payload.message);
    });

    socket.on('message:delete', (payload: { chatId: string; messageId: string }) => {
      socket.to(`chat_${payload.chatId}`).emit('message:deleted', payload.messageId);
    });

    socket.on('chat:clear', (payload: { chatId: string }) => {
      socket.to(`chat_${payload.chatId}`).emit('chat:cleared', payload.chatId);
    });

    socket.on('reaction:add', (payload: { chatId: string; messageId: string; reaction: any }) => {
      socket.to(`chat_${payload.chatId}`).emit('reaction:added', payload);
    });

    socket.on('reaction:remove', (payload: { chatId: string; messageId: string; reaction: any }) => {
      socket.to(`chat_${payload.chatId}`).emit('reaction:removed', payload);
    });

    // 6. WebRTC Signaling Events
    socket.on('call:initiate', (payload: { targetUserId: string; chatId: string; callId: string; callType: 'voice' | 'video' }) => {
      // Emit calling notification directly to target user socket if online
      socket.broadcast.emit(`call:ringing:${payload.targetUserId}`, {
        callerId: userId,
        chatId: payload.chatId,
        callId: payload.callId,
        callType: payload.callType
      });
    });

    socket.on('call:accept', (payload: { callerId: string; callId: string }) => {
      socket.broadcast.emit(`call:accepted:${payload.callerId}`, { callId: payload.callId });
    });

    socket.on('call:reject', (payload: { callerId: string; callId: string }) => {
      socket.broadcast.emit(`call:rejected:${payload.callerId}`, { callId: payload.callId });
    });

    socket.on('call:signal', (payload: { targetUserId: string; signal: any }) => {
      socket.broadcast.emit(`call:signal:${payload.targetUserId}`, {
        senderId: userId,
        signal: payload.signal
      });
    });

    socket.on('call:end', (payload: { targetUserId: string }) => {
      socket.broadcast.emit(`call:ended:${payload.targetUserId}`);
    });

    // 7. Disconnection Status updates
    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.id} (User: ${userId})`);
      try {
        await userRepo.updateStatus(userId, 'offline');
        socket.broadcast.emit('presence:update', { userId, status: 'offline', lastSeen: new Date() });
      } catch (err) {
        logger.error('Error updating presence on disconnect:', err);
      }
    });
  });
};

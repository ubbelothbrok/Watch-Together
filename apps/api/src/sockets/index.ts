import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { getRedisPub, getRedisSub } from '../infrastructure/redis.js';
import { authSocketMiddleware } from './authSocketMiddleware.js';
import { registerRoomHandlers } from './roomSocketHandler.js';
import { registerPlaybackHandlers } from './playbackSocketHandler.js';
import { registerChatHandlers } from './chatSocketHandler.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from '@watch-together/shared';

export function initializeSocketIO(
  httpServer: HttpServer,
): Server<ClientToServerEvents, ServerToClientEvents, any, SocketData> {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, any, SocketData>(httpServer, {
    cors: {
      origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Attach Redis adapter for horizontal multi-instance synchronization
  const pubClient = getRedisPub();
  const subClient = getRedisSub();
  io.adapter(createAdapter(pubClient, subClient));

  // Apply authentication middleware
  io.use(authSocketMiddleware);

  // Connection lifecycle
  io.on('connection', (socket) => {
    logger.info(
      { socketId: socket.id, userId: socket.data.userId, username: socket.data.username },
      'Socket connected and authenticated',
    );

    registerRoomHandlers(io, socket);
    registerPlaybackHandlers(io, socket);
    registerChatHandlers(io, socket);

    socket.on('disconnect', (reason) => {
      logger.info({ socketId: socket.id, userId: socket.data.userId, reason }, 'Socket disconnected');
    });
  });

  logger.info('✅ Socket.IO initialized with Redis adapter');
  return io;
}

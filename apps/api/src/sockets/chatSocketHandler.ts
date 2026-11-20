import type { Server, Socket } from 'socket.io';
import { chatService } from '../services/chatService.js';
import { logger } from '../config/logger.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
  ChatSendPayload,
  ChatTypingPayload,
} from '@watch-together/shared';

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, any, SocketData>;
type AppServer = Server<ClientToServerEvents, ServerToClientEvents, any, SocketData>;

export function registerChatHandlers(io: AppServer, socket: AppSocket): void {
  const { userId, username } = socket.data;

  socket.on('chat:send', async (payload: ChatSendPayload, ack) => {
    const { roomId, content } = payload;

    try {
      // 1. Persist message in PostgreSQL
      const message = await chatService.sendMessage(roomId, userId, content);

      // 2. Broadcast to all users in the room
      io.to(roomId).emit('chat:message', message);

      if (typeof ack === 'function') {
        ack({ success: true, message });
      }
    } catch (err: unknown) {
      logger.warn({ err, roomId, userId }, 'Chat message rejected');
      if (typeof ack === 'function') {
        ack({
          success: false,
          error: err instanceof Error ? err.message : 'Failed to send message',
        });
      }
    }
  });

  socket.on('chat:typing', (payload: ChatTypingPayload) => {
    const { roomId } = payload;
    // Broadcast typing indicator to other room members
    socket.to(roomId).emit('chat:typing-update', {
      roomId,
      userId,
      username,
      isTyping: true,
    });
  });
}

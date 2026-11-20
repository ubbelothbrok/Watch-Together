import type { Server, Socket } from 'socket.io';
import { roomService } from '../services/roomService.js';
import { playbackService } from '../services/playbackService.js';
import { presenceService } from '../services/presenceService.js';
import { videoRepository } from '../repositories/videoRepository.js';
import { logger } from '../config/logger.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
  RoomJoinPayload,
} from '@watch-together/shared';

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, any, SocketData>;
type AppServer = Server<ClientToServerEvents, ServerToClientEvents, any, SocketData>;

export function registerRoomHandlers(io: AppServer, socket: AppSocket): void {
  const { userId, username, avatarUrl } = socket.data;

  socket.on('room:join', async (payload: RoomJoinPayload, ack) => {
    const { roomId } = payload;
    try {
      // 1. Verify room exists and user is a member
      const room = await roomService.getRoomById(roomId, userId);

      // 2. Join Socket.IO room channel
      socket.join(roomId);

      // 3. Track presence in Redis
      const isNewlyOnline = await presenceService.userConnected(roomId, userId);
      if (isNewlyOnline) {
        socket.to(roomId).emit('presence:online', {
          roomId,
          userId,
          username,
          avatarUrl,
        });
      }

      // 4. Retrieve current authoritative playback state & active video
      const playbackState = await playbackService.getPlaybackState(roomId);
      const activeVideo = await videoRepository.findActiveByRoomId(roomId);

      // 5. Send acknowledgment to joining user
      const joinedData = {
        roomId,
        playbackState,
        members: room.members,
        activeVideo: activeVideo
          ? {
              id: activeVideo.id,
              roomId: activeVideo.roomId,
              url: activeVideo.url,
              title: activeVideo.title,
              provider: activeVideo.provider,
              duration: activeVideo.duration,
              thumbnail: activeVideo.thumbnail,
              isActive: activeVideo.isActive,
              createdAt: activeVideo.createdAt.toISOString(),
              addedBy: {
                id: activeVideo.addedBy.id,
                username: activeVideo.addedBy.username,
              },
            }
          : null,
      };

      if (typeof ack === 'function') {
        ack(joinedData);
      }

      // 6. Broadcast to peer members
      const currentMember = room.members.find((m) => m.userId === userId);
      if (currentMember) {
        socket.to(roomId).emit('room:member-joined', {
          roomId,
          member: currentMember,
        });
      }

      logger.info({ roomId, userId, username }, 'User joined Socket.IO room');
    } catch (err: unknown) {
      logger.error({ err, roomId, userId }, 'Failed to join room');
      if (typeof ack === 'function') {
        ack({
          roomId,
          code: 'ROOM_JOIN_FAILED',
          message: err instanceof Error ? err.message : 'Failed to join room',
        });
      }
    }
  });

  socket.on('room:leave', async (payload: RoomJoinPayload) => {
    const { roomId } = payload;
    socket.leave(roomId);

    const isOffline = await presenceService.userDisconnected(roomId, userId);
    if (isOffline) {
      io.to(roomId).emit('presence:offline', {
        roomId,
        userId,
        username,
      });
    }

    io.to(roomId).emit('room:member-left', {
      roomId,
      userId,
      username,
    });
  });

  socket.on('disconnecting', async () => {
    for (const roomId of socket.rooms) {
      if (roomId !== socket.id) {
        const isOffline = await presenceService.userDisconnected(roomId, userId);
        if (isOffline) {
          io.to(roomId).emit('presence:offline', {
            roomId,
            userId,
            username,
          });
        }
      }
    }
  });
}

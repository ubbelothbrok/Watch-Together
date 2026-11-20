import type { Server, Socket } from 'socket.io';
import { playbackService } from '../services/playbackService.js';
import { logger } from '../config/logger.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
  PlaybackCommand,
  PlaybackSyncRequestPayload,
} from '@watch-together/shared';

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, any, SocketData>;
type AppServer = Server<ClientToServerEvents, ServerToClientEvents, any, SocketData>;

export function registerPlaybackHandlers(io: AppServer, socket: AppSocket): void {
  const { userId } = socket.data;

  /**
   * Handles authoritative playback mutation commands (play, pause, seek, set-rate, load-video).
   */
  socket.on('playback:command', async (command: PlaybackCommand, ack) => {
    const { roomId } = command;

    try {
      // 1. Process mutation on authoritative service
      const updatedState = await playbackService.processCommand(userId, command);

      // 2. Acknowledge the initiating socket
      if (typeof ack === 'function') {
        ack({ state: updatedState });
      }

      // 3. Broadcast updated authoritative state to ALL clients in the room (including sender)
      io.to(roomId).emit('playback:update', { state: updatedState });

      logger.info(
        { roomId, userId, type: command.type, version: updatedState.version, position: updatedState.position },
        'Authoritative playback updated',
      );
    } catch (err: unknown) {
      logger.warn({ err, roomId, userId, command }, 'Playback command rejected');

      // If stale version error, return current state for client resynchronization
      const currentState = await playbackService.getPlaybackState(roomId).catch(() => undefined);

      const errorPayload = {
        roomId,
        code: (err as { code?: string })?.code ?? 'PLAYBACK_COMMAND_ERROR',
        message: err instanceof Error ? err.message : 'Command rejected',
        currentState,
      };

      if (typeof ack === 'function') {
        ack(errorPayload);
      }

      socket.emit('playback:error', errorPayload);
    }
  });

  /**
   * Responds to explicit client drift sync requests.
   */
  socket.on('playback:sync-request', async (payload: PlaybackSyncRequestPayload) => {
    try {
      const state = await playbackService.getPlaybackState(payload.roomId);
      socket.emit('playback:sync-response', { state });
    } catch (err) {
      logger.error({ err, roomId: payload.roomId }, 'Failed to compute sync response');
    }
  });
}

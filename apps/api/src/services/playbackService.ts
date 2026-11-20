import { getRedisClient } from '../infrastructure/redis.js';
import { videoRepository } from '../repositories/videoRepository.js';
import { roomRepository } from '../repositories/roomRepository.js';
import { RedisKeys, ErrorCode } from '@watch-together/shared';
import { AppError } from '../middleware/errorHandler.js';
import type { PlaybackState, PlaybackCommand, VideoProvider } from '@watch-together/shared';

export class PlaybackService {
  /**
   * Calculates the current authoritative playback position based on server time.
   */
  calculateCurrentPosition(state: PlaybackState): number {
    if (state.status === 'paused') {
      return state.position;
    }
    const elapsedSeconds = (Date.now() - state.anchorTime) / 1000;
    const calculated = state.position + elapsedSeconds * state.playbackRate;
    return Math.max(0, calculated);
  }

  /**
   * Retrieves current playback state from Redis. If none exists, initializes it.
   */
  async getPlaybackState(roomId: string): Promise<PlaybackState> {
    const redis = getRedisClient();
    const key = RedisKeys.playback(roomId);
    const cached = await redis.get(key);

    if (cached) {
      try {
        const state = JSON.parse(cached) as PlaybackState;
        // Compute live position
        return {
          ...state,
          position: this.calculateCurrentPosition(state),
        };
      } catch {
        // Fallback to fresh state
      }
    }

    // Initialize state from database active video
    const activeVideo = await videoRepository.findActiveByRoomId(roomId);

    const freshState: PlaybackState = {
      roomId,
      videoId: activeVideo?.id ?? null,
      videoUrl: activeVideo?.url ?? null,
      videoProvider: (activeVideo?.provider as VideoProvider) ?? null,
      status: 'paused',
      position: 0,
      playbackRate: 1,
      anchorTime: Date.now(),
      version: 0,
      updatedBy: null,
    };

    await redis.set(key, JSON.stringify(freshState));
    return freshState;
  }

  /**
   * Processes an incoming playback command atomically with state versioning.
   */
  async processCommand(userId: string, command: PlaybackCommand): Promise<PlaybackState> {
    const { roomId, type, expectedVersion } = command;
    const redis = getRedisClient();
    const key = RedisKeys.playback(roomId);

    // 1. Verify user is a member of the room
    const member = await roomRepository.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to control playback');
    }

    // 2. Fetch current state
    const cached = await redis.get(key);
    let state: PlaybackState;
    if (cached) {
      state = JSON.parse(cached) as PlaybackState;
    } else {
      state = await this.getPlaybackState(roomId);
    }

    // 3. Stale version check – optimistic concurrency control
    // If expectedVersion is less than current version, reject the stale command
    if (expectedVersion !== state.version) {
      throw new AppError(
        409,
        ErrorCode.STALE_PLAYBACK_VERSION,
        `Stale playback version. Expected ${state.version}, received ${expectedVersion}`,
      );
    }

    // 4. Calculate current timestamp before state change
    const currentPos = this.calculateCurrentPosition(state);
    const now = Date.now();
    let updated: PlaybackState;

    switch (type) {
      case 'play':
        updated = {
          ...state,
          status: 'playing',
          position: currentPos,
          anchorTime: now,
          version: state.version + 1,
          updatedBy: userId,
        };
        break;

      case 'pause':
        updated = {
          ...state,
          status: 'paused',
          position: currentPos,
          anchorTime: now,
          version: state.version + 1,
          updatedBy: userId,
        };
        break;

      case 'seek': {
        const seekTo = Math.max(0, command.position ?? 0);
        updated = {
          ...state,
          position: seekTo,
          anchorTime: now,
          version: state.version + 1,
          updatedBy: userId,
        };
        break;
      }

      case 'set-rate': {
        const rate = command.playbackRate ?? 1;
        updated = {
          ...state,
          position: currentPos,
          playbackRate: rate,
          anchorTime: now,
          version: state.version + 1,
          updatedBy: userId,
        };
        break;
      }

      case 'load-video': {
        if (!command.videoId) {
          throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Video ID required for load-video');
        }
        const video = await videoRepository.findById(command.videoId);
        if (!video || video.roomId !== roomId) {
          throw new AppError(404, ErrorCode.VIDEO_NOT_FOUND, 'Video not found');
        }
        await videoRepository.setActiveVideo(roomId, command.videoId);

        updated = {
          ...state,
          videoId: video.id,
          videoUrl: video.url,
          videoProvider: video.provider as VideoProvider,
          status: 'paused',
          position: 0,
          playbackRate: 1,
          anchorTime: now,
          version: state.version + 1,
          updatedBy: userId,
        };
        break;
      }

      default:
        throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Unknown playback command');
    }

    // 5. Persist updated authoritative state in Redis
    await redis.set(key, JSON.stringify(updated));
    return updated;
  }
}

export const playbackService = new PlaybackService();

import { getRedisClient } from '../infrastructure/redis.js';
import { RedisKeys, PRESENCE_CONFIG } from '@watch-together/shared';
import type { ParticipantPresence } from '@watch-together/shared';
import { userRepository } from '../repositories/userRepository.js';

export class PresenceService {
  /**
   * Increments connection counter for a user in a room.
   * Returns true if user just transitioned from offline to online.
   */
  async userConnected(roomId: string, userId: string): Promise<boolean> {
    const redis = getRedisClient();
    const presenceKey = RedisKeys.presence(roomId);

    const count = await redis.hincrby(presenceKey, userId, 1);
    await redis.expire(presenceKey, PRESENCE_CONFIG.presenceTtlSeconds);

    // If count was 0 before (now 1), user is newly online
    return count === 1;
  }

  /**
   * Decrements connection counter for a user in a room.
   * Returns true if user has 0 remaining active connections (went offline).
   */
  async userDisconnected(roomId: string, userId: string): Promise<boolean> {
    const redis = getRedisClient();
    const presenceKey = RedisKeys.presence(roomId);

    const count = await redis.hincrby(presenceKey, userId, -1);

    if (count <= 0) {
      await redis.hdel(presenceKey, userId);
      return true;
    }
    return false;
  }

  /**
   * Retrieves the list of currently online participants in a room.
   */
  async getOnlineParticipants(roomId: string): Promise<ParticipantPresence[]> {
    const redis = getRedisClient();
    const presenceKey = RedisKeys.presence(roomId);
    const userCounts = await redis.hgetall(presenceKey);

    const userIds = Object.keys(userCounts);
    const participants: ParticipantPresence[] = [];

    for (const id of userIds) {
      const user = await userRepository.findById(id);
      if (user) {
        participants.push({
          userId: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          isOnline: true,
          socketCount: parseInt(userCounts[id] || '1', 10),
        });
      }
    }

    return participants;
  }
}

export const presenceService = new PresenceService();

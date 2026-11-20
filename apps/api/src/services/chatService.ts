import { prisma } from '../infrastructure/database.js';
import { roomRepository } from '../repositories/roomRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode, CHAT_CONFIG } from '@watch-together/shared';
import type { ChatMessagePublic } from '@watch-together/shared';

export class ChatService {
  /**
   * Persists a chat message in PostgreSQL and returns the sanitized public object.
   */
  async sendMessage(roomId: string, userId: string, content: string): Promise<ChatMessagePublic> {
    // 1. Verify membership
    const member = await roomRepository.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to chat');
    }

    const trimmed = content.trim();
    if (!trimmed || trimmed.length > CHAT_CONFIG.maxMessageLength) {
      throw new AppError(400, ErrorCode.VALIDATION_ERROR, 'Invalid message length');
    }

    const message = await prisma.chatMessage.create({
      data: {
        roomId,
        userId,
        content: trimmed,
      },
      include: {
        user: {
          select: { id: true, username: true, avatarUrl: true },
        },
      },
    });

    return {
      id: message.id,
      roomId: message.roomId,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
      user: {
        id: message.user.id,
        username: message.user.username,
        avatarUrl: message.user.avatarUrl,
      },
    };
  }

  /**
   * Fetches paginated chat history for a room.
   */
  async getMessages(roomId: string, userId: string, page = 1, perPage = 50): Promise<ChatMessagePublic[]> {
    const member = await roomRepository.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to view chat');
    }

    const messages = await prisma.chatMessage.findMany({
      where: { roomId },
      include: {
        user: {
          select: { id: true, username: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * perPage,
      take: perPage,
    });

    // Return in chronological order
    return messages.reverse().map((m) => ({
      id: m.id,
      roomId: m.roomId,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
      user: {
        id: m.user.id,
        username: m.user.username,
        avatarUrl: m.user.avatarUrl,
      },
    }));
  }
}

export const chatService = new ChatService();

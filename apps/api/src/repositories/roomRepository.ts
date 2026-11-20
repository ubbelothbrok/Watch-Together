import { prisma } from '../infrastructure/database.js';
import type { Room, RoomMember, MemberRole, Prisma } from '@prisma/client';

export type RoomWithDetails = Room & {
  owner: { id: string; username: string; avatarUrl: string | null };
  members: (RoomMember & {
    user: { id: string; username: string; avatarUrl: string | null };
  })[];
  _count: { members: number };
};

export class RoomRepository {
  async create(data: {
    name: string;
    slug: string;
    ownerId: string;
    inviteCode: string;
    isPrivate?: boolean;
    maxParticipants?: number;
  }): Promise<Room> {
    return prisma.$transaction(async (tx) => {
      const room = await tx.room.create({
        data: {
          name: data.name,
          slug: data.slug,
          ownerId: data.ownerId,
          inviteCode: data.inviteCode,
          isPrivate: data.isPrivate ?? false,
          maxParticipants: data.maxParticipants ?? 10,
        },
      });

      // Automatically add the creator as the OWNER member
      await tx.roomMember.create({
        data: {
          roomId: room.id,
          userId: data.ownerId,
          role: 'OWNER',
        },
      });

      return room;
    });
  }

  async findById(id: string): Promise<RoomWithDetails | null> {
    return prisma.room.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, username: true, avatarUrl: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, username: true, avatarUrl: true },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
        _count: {
          select: { members: true },
        },
      },
    });
  }

  async findByInviteCode(inviteCode: string): Promise<RoomWithDetails | null> {
    return prisma.room.findUnique({
      where: { inviteCode },
      include: {
        owner: {
          select: { id: true, username: true, avatarUrl: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, username: true, avatarUrl: true },
            },
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });
  }

  async findBySlug(slug: string): Promise<Room | null> {
    return prisma.room.findUnique({
      where: { slug },
    });
  }

  async findUserRooms(userId: string): Promise<Room[]> {
    return prisma.room.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findPublicRooms(limit = 20): Promise<RoomWithDetails[]> {
    return prisma.room.findMany({
      where: {
        isPrivate: false,
        isLocked: false,
      },
      include: {
        owner: {
          select: { id: true, username: true, avatarUrl: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, username: true, avatarUrl: true },
            },
          },
        },
        _count: {
          select: { members: true },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: Prisma.RoomUpdateInput): Promise<Room> {
    return prisma.room.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.room.delete({
      where: { id },
    });
  }

  // --- Members ---
  async findMember(roomId: string, userId: string): Promise<RoomMember | null> {
    return prisma.roomMember.findUnique({
      where: {
        roomId_userId: { roomId, userId },
      },
    });
  }

  async addMember(roomId: string, userId: string, role: MemberRole = 'MEMBER'): Promise<RoomMember> {
    return prisma.roomMember.create({
      data: {
        roomId,
        userId,
        role,
      },
    });
  }

  async removeMember(roomId: string, userId: string): Promise<void> {
    await prisma.roomMember.deleteMany({
      where: { roomId, userId },
    });
  }

  async updateMemberRole(roomId: string, userId: string, role: MemberRole): Promise<RoomMember> {
    return prisma.roomMember.update({
      where: {
        roomId_userId: { roomId, userId },
      },
      data: { role },
    });
  }

  async transferOwnership(roomId: string, oldOwnerId: string, newOwnerId: string): Promise<void> {
    await prisma.$transaction([
      prisma.room.update({
        where: { id: roomId },
        data: { ownerId: newOwnerId },
      }),
      prisma.roomMember.update({
        where: { roomId_userId: { roomId, userId: oldOwnerId } },
        data: { role: 'ADMIN' },
      }),
      prisma.roomMember.update({
        where: { roomId_userId: { roomId, userId: newOwnerId } },
        data: { role: 'OWNER' },
      }),
    ]);
  }
}

export const roomRepository = new RoomRepository();

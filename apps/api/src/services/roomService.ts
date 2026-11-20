import crypto from 'crypto';
import { roomRepository, type RoomRepository, type RoomWithDetails } from '../repositories/roomRepository.js';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode, ROOM_CONFIG } from '@watch-together/shared';
import type { CreateRoomInput, UpdateRoomInput, RoomWithMembers, RoomMemberPublic } from '@watch-together/shared';
import type { Room } from '@prisma/client';

export class RoomService {
  constructor(private rooms: RoomRepository = roomRepository) {}

  /**
   * Generates a cryptographically random, user-friendly 8-character invitation code.
   */
  generateInviteCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // omitted confusing chars (I, O, 0, 1)
    const bytes = crypto.randomBytes(ROOM_CONFIG.inviteCodeLength);
    let code = '';
    for (let i = 0; i < ROOM_CONFIG.inviteCodeLength; i++) {
      code += chars[bytes[i]! % chars.length];
    }
    return code;
  }

  /**
   * Creates a unique URL-friendly slug from the room name.
   */
  generateSlug(name: string): string {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    const suffix = crypto.randomBytes(3).toString('hex');
    return `${base}-${suffix}`;
  }

  /**
   * Creates a new watch room.
   */
  async createRoom(ownerId: string, input: CreateRoomInput): Promise<Room> {
    const inviteCode = this.generateInviteCode();
    const slug = this.generateSlug(input.name);

    return this.rooms.create({
      name: input.name,
      slug,
      ownerId,
      inviteCode,
      isPrivate: input.isPrivate,
      maxParticipants: input.maxParticipants,
    });
  }

  /**
   * Retrieves room details by ID, validating access permissions.
   */
  async getRoomById(roomId: string, userId: string): Promise<RoomWithMembers> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    // If private, only members may view details
    if (room.isPrivate) {
      const isMember = room.members.some((m) => m.userId === userId);
      if (!isMember) {
        throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'This room is private');
      }
    }

    return this.toRoomWithMembers(room);
  }

  /**
   * Joins a room using an invite code.
   */
  async joinRoomByInviteCode(userId: string, inviteCode: string): Promise<RoomWithMembers> {
    const room = await this.rooms.findByInviteCode(inviteCode.toUpperCase());
    if (!room) {
      throw new AppError(404, ErrorCode.INVALID_INVITE_CODE, 'Invalid invitation code');
    }

    // Check if room is locked
    if (room.isLocked) {
      throw new AppError(403, ErrorCode.ROOM_LOCKED, 'This room is currently locked by the host');
    }

    // Check if user is already a member
    const existingMember = room.members.find((m) => m.userId === userId);
    if (existingMember) {
      return this.toRoomWithMembers(room);
    }

    // Check room capacity
    if (room._count.members >= room.maxParticipants) {
      throw new AppError(403, ErrorCode.ROOM_FULL, 'This room has reached maximum capacity');
    }

    // Add user as MEMBER
    await this.rooms.addMember(room.id, userId, 'MEMBER');

    // Return fresh room state
    const updated = await this.rooms.findById(room.id);
    return this.toRoomWithMembers(updated!);
  }

  /**
   * Leaves a room.
   */
  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    const member = room.members.find((m) => m.userId === userId);
    if (!member) {
      throw new AppError(400, ErrorCode.NOT_ROOM_MEMBER, 'You are not a member of this room');
    }

    // Room owner cannot simply leave – they must transfer ownership or delete the room
    if (room.ownerId === userId) {
      throw new AppError(
        400,
        ErrorCode.OWNER_CANNOT_LEAVE,
        'Room owner cannot leave. Transfer ownership or delete the room.',
      );
    }

    await this.rooms.removeMember(roomId, userId);
  }

  /**
   * Updates room settings (Owner or Admin only).
   */
  async updateRoom(roomId: string, userId: string, input: UpdateRoomInput): Promise<Room> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    const member = room.members.find((m) => m.userId === userId);
    if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Only room owners and admins can update room settings');
    }

    return this.rooms.update(roomId, {
      ...(input.name && { name: input.name }),
      ...(input.isPrivate !== undefined && { isPrivate: input.isPrivate }),
      ...(input.isLocked !== undefined && { isLocked: input.isLocked }),
      ...(input.maxParticipants !== undefined && { maxParticipants: input.maxParticipants }),
    });
  }

  /**
   * Deletes a room (Owner only).
   */
  async deleteRoom(roomId: string, userId: string): Promise<void> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    if (room.ownerId !== userId) {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Only the room owner can delete the room');
    }

    await this.rooms.delete(roomId);
  }

  /**
   * Kicks a participant from the room (Owner or Admin only).
   */
  async kickMember(roomId: string, actorId: string, targetUserId: string): Promise<void> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    const actor = room.members.find((m) => m.userId === actorId);
    if (!actor || (actor.role !== 'OWNER' && actor.role !== 'ADMIN')) {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Permission denied');
    }

    if (targetUserId === room.ownerId) {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Cannot remove the room owner');
    }

    const target = room.members.find((m) => m.userId === targetUserId);
    if (!target) {
      throw new AppError(404, ErrorCode.NOT_ROOM_MEMBER, 'Target user is not a member of this room');
    }

    // Admins cannot kick other admins
    if (actor.role === 'ADMIN' && target.role === 'ADMIN') {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Admins cannot remove other admins');
    }

    await this.rooms.removeMember(roomId, targetUserId);
  }

  /**
   * Transfers ownership to another member.
   */
  async transferOwnership(roomId: string, currentOwnerId: string, newOwnerId: string): Promise<void> {
    const room = await this.rooms.findById(roomId);
    if (!room) {
      throw new AppError(404, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
    }

    if (room.ownerId !== currentOwnerId) {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Only the current room owner can transfer ownership');
    }

    const newOwnerMember = room.members.find((m) => m.userId === newOwnerId);
    if (!newOwnerMember) {
      throw new AppError(404, ErrorCode.NOT_ROOM_MEMBER, 'Target user is not a member of this room');
    }

    await this.rooms.transferOwnership(roomId, currentOwnerId, newOwnerId);
  }

  /**
   * Lists rooms the user has joined.
   */
  async getUserRooms(userId: string): Promise<Room[]> {
    return this.rooms.findUserRooms(userId);
  }

  /**
   * Lists public rooms.
   */
  async getPublicRooms(limit = 20): Promise<RoomWithMembers[]> {
    const rooms = await this.rooms.findPublicRooms(limit);
    return rooms.map((r) => this.toRoomWithMembers(r));
  }

  private toRoomWithMembers(room: RoomWithDetails): RoomWithMembers {
    const members: RoomMemberPublic[] = room.members.map((m) => ({
      id: m.id,
      userId: m.userId,
      role: m.role,
      joinedAt: m.joinedAt.toISOString(),
      user: {
        id: m.user.id,
        username: m.user.username,
        avatarUrl: m.user.avatarUrl,
      },
    }));

    return {
      id: room.id,
      name: room.name,
      slug: room.slug,
      ownerId: room.ownerId,
      inviteCode: room.inviteCode,
      isPrivate: room.isPrivate,
      isLocked: room.isLocked,
      maxParticipants: room.maxParticipants,
      createdAt: room.createdAt.toISOString(),
      updatedAt: room.updatedAt.toISOString(),
      members,
      memberCount: room._count?.members ?? members.length,
    };
  }
}

export const roomService = new RoomService();

import type { Request, Response } from 'express';
import { roomService } from '../services/roomService.js';
import type { CreateRoomInput, JoinRoomInput, UpdateRoomInput } from '@watch-together/shared';

export class RoomController {
  async createRoom(req: Request, res: Response): Promise<void> {
    const input = req.body as CreateRoomInput;
    const room = await roomService.createRoom(req.user!.id, input);

    res.status(201).json({
      success: true,
      data: room,
    });
  }

  async getRoom(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const room = await roomService.getRoomById(roomId, req.user!.id);

    res.status(200).json({
      success: true,
      data: room,
    });
  }

  async getUserRooms(req: Request, res: Response): Promise<void> {
    const rooms = await roomService.getUserRooms(req.user!.id);

    res.status(200).json({
      success: true,
      data: rooms,
    });
  }

  async getPublicRooms(_req: Request, res: Response): Promise<void> {
    const rooms = await roomService.getPublicRooms();

    res.status(200).json({
      success: true,
      data: rooms,
    });
  }

  async joinRoom(req: Request, res: Response): Promise<void> {
    const input = req.body as JoinRoomInput;
    const room = await roomService.joinRoomByInviteCode(req.user!.id, input.inviteCode);

    res.status(200).json({
      success: true,
      data: room,
    });
  }

  async leaveRoom(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    await roomService.leaveRoom(roomId, req.user!.id);

    res.status(200).json({
      success: true,
      data: { message: 'Successfully left the room' },
    });
  }

  async updateRoom(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const input = req.body as UpdateRoomInput;
    const updated = await roomService.updateRoom(roomId, req.user!.id, input);

    res.status(200).json({
      success: true,
      data: updated,
    });
  }

  async deleteRoom(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    await roomService.deleteRoom(roomId, req.user!.id);

    res.status(200).json({
      success: true,
      data: { message: 'Room deleted successfully' },
    });
  }

  async kickMember(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const targetUserId = req.params['userId'] as string;
    await roomService.kickMember(roomId, req.user!.id, targetUserId);

    res.status(200).json({
      success: true,
      data: { message: 'Participant removed successfully' },
    });
  }

  async transferOwnership(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const { newOwnerId } = req.body as { newOwnerId: string };
    await roomService.transferOwnership(roomId, req.user!.id, newOwnerId);

    res.status(200).json({
      success: true,
      data: { message: 'Ownership transferred successfully' },
    });
  }
}

export const roomController = new RoomController();

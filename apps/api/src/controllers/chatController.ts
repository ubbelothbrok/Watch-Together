import type { Request, Response } from 'express';
import { chatService } from '../services/chatService.js';

export class ChatController {
  async getMessages(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const page = parseInt(req.query['page'] as string) || 1;
    const perPage = parseInt(req.query['perPage'] as string) || 50;

    const messages = await chatService.getMessages(roomId, req.user!.id, page, perPage);

    res.status(200).json({
      success: true,
      data: messages,
    });
  }
}

export const chatController = new ChatController();

import type { Request, Response } from 'express';
import { videoService } from '../services/videoService.js';
import type { AddVideoInput } from '@watch-together/shared';

export class VideoController {
  async addVideo(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const input = req.body as AddVideoInput;
    const video = await videoService.addVideo(roomId, req.user!.id, input);

    res.status(201).json({
      success: true,
      data: video,
    });
  }

  async getVideos(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const videos = await videoService.getRoomVideos(roomId, req.user!.id);

    res.status(200).json({
      success: true,
      data: videos,
    });
  }

  async selectVideo(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const videoId = req.params['videoId'] as string;
    const video = await videoService.selectActiveVideo(roomId, videoId, req.user!.id);

    res.status(200).json({
      success: true,
      data: video,
    });
  }

  async removeVideo(req: Request, res: Response): Promise<void> {
    const roomId = req.params['roomId'] as string;
    const videoId = req.params['videoId'] as string;
    await videoService.removeVideo(roomId, videoId, req.user!.id);

    res.status(200).json({
      success: true,
      data: { message: 'Video removed from room queue' },
    });
  }
}

export const videoController = new VideoController();

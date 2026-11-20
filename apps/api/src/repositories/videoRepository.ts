import { prisma } from '../infrastructure/database.js';
import type { Video, VideoProvider } from '@prisma/client';

export type VideoWithAddedBy = Video & {
  addedBy: { id: string; username: string };
};

export class VideoRepository {
  async create(data: {
    roomId: string;
    addedById: string;
    url: string;
    title?: string | null;
    provider: VideoProvider;
    duration?: number | null;
    thumbnail?: string | null;
    isActive?: boolean;
  }): Promise<Video> {
    return prisma.video.create({
      data,
    });
  }

  async findById(id: string): Promise<VideoWithAddedBy | null> {
    return prisma.video.findUnique({
      where: { id },
      include: {
        addedBy: {
          select: { id: true, username: true },
        },
      },
    });
  }

  async findByRoomId(roomId: string): Promise<VideoWithAddedBy[]> {
    return prisma.video.findMany({
      where: { roomId },
      include: {
        addedBy: {
          select: { id: true, username: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findActiveByRoomId(roomId: string): Promise<VideoWithAddedBy | null> {
    return prisma.video.findFirst({
      where: { roomId, isActive: true },
      include: {
        addedBy: {
          select: { id: true, username: true },
        },
      },
    });
  }

  async setActiveVideo(roomId: string, videoId: string): Promise<VideoWithAddedBy> {
    return prisma.$transaction(async (tx) => {
      // Deactivate any currently active video in this room
      await tx.video.updateMany({
        where: { roomId, isActive: true },
        data: { isActive: false },
      });

      // Activate the chosen video
      return tx.video.update({
        where: { id: videoId },
        data: { isActive: true },
        include: {
          addedBy: {
            select: { id: true, username: true },
          },
        },
      });
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.video.delete({
      where: { id },
    });
  }
}

export const videoRepository = new VideoRepository();

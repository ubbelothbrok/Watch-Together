import { videoRepository, type VideoRepository } from '../repositories/videoRepository.js';
import { roomRepository, type RoomRepository } from '../repositories/roomRepository.js';
import { validateAndParseVideoUrl } from '../utils/urlValidator.js';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode } from '@watch-together/shared';
import type { AddVideoInput, VideoPublic } from '@watch-together/shared';
import type { Video } from '@prisma/client';

export class VideoService {
  constructor(
    private videos: VideoRepository = videoRepository,
    private rooms: RoomRepository = roomRepository,
  ) {}

  /**
   * Adds a video to a room queue.
   */
  async addVideo(roomId: string, userId: string, input: AddVideoInput): Promise<VideoPublic> {
    // 1. Verify user is a member of the room
    const member = await this.rooms.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to add videos');
    }

    // 2. Validate URL & detect provider
    const parsed = validateAndParseVideoUrl(input.url);

    // 3. Determine if room already has an active video; if not, make this one active
    const currentActive = await this.videos.findActiveByRoomId(roomId);
    const shouldBeActive = !currentActive;

    const thumbnail = parsed.youtubeId
      ? `https://img.youtube.com/vi/${parsed.youtubeId}/hqdefault.jpg`
      : null;

    const video = await this.videos.create({
      roomId,
      addedById: userId,
      url: parsed.canonicalUrl,
      title: parsed.title ?? (parsed.youtubeId ? `YouTube Video (${parsed.youtubeId})` : 'Shared Video'),
      provider: parsed.provider,
      thumbnail,
      isActive: shouldBeActive,
    });

    // Fetch with relation
    const complete = await this.videos.findById(video.id);
    return this.toPublicVideo(complete!);
  }

  /**
   * Lists all queued videos for a room.
   */
  async getRoomVideos(roomId: string, userId: string): Promise<VideoPublic[]> {
    const member = await this.rooms.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to view videos');
    }

    const list = await this.videos.findByRoomId(roomId);
    return list.map((v) => this.toPublicVideo(v));
  }

  /**
   * Selects an existing video from the queue as the active video.
   */
  async selectActiveVideo(roomId: string, videoId: string, userId: string): Promise<VideoPublic> {
    const member = await this.rooms.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room to change video');
    }

    const video = await this.videos.findById(videoId);
    if (!video || video.roomId !== roomId) {
      throw new AppError(404, ErrorCode.VIDEO_NOT_FOUND, 'Video not found in this room');
    }

    const activated = await this.videos.setActiveVideo(roomId, videoId);
    return this.toPublicVideo(activated);
  }

  /**
   * Removes a video from the room queue.
   */
  async removeVideo(roomId: string, videoId: string, userId: string): Promise<void> {
    const member = await this.rooms.findMember(roomId, userId);
    if (!member) {
      throw new AppError(403, ErrorCode.NOT_ROOM_MEMBER, 'Must be a member of the room');
    }

    const video = await this.videos.findById(videoId);
    if (!video || video.roomId !== roomId) {
      throw new AppError(404, ErrorCode.VIDEO_NOT_FOUND, 'Video not found in this room');
    }

    // Only creator of the video or room OWNER/ADMIN can remove it
    if (video.addedById !== userId && member.role !== 'OWNER' && member.role !== 'ADMIN') {
      throw new AppError(403, ErrorCode.PERMISSION_DENIED, 'Not permitted to remove this video');
    }

    await this.videos.delete(videoId);
  }

  toPublicVideo(video: Video & { addedBy?: { id: string; username: string } }): VideoPublic {
    return {
      id: video.id,
      roomId: video.roomId,
      url: video.url,
      title: video.title,
      provider: video.provider,
      duration: video.duration,
      thumbnail: video.thumbnail,
      isActive: video.isActive,
      createdAt: video.createdAt.toISOString(),
      addedBy: {
        id: video.addedBy?.id ?? video.addedById,
        username: video.addedBy?.username ?? 'Unknown',
      },
    };
  }
}

export const videoService = new VideoService();

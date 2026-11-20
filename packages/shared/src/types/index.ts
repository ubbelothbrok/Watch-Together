// =============================================================================
// Shared TypeScript types for WatchTogether
// =============================================================================

// --- User ---
export interface UserPublic {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface UserProfile extends UserPublic {
  updatedAt: string;
}

// --- Room ---
export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface RoomPublic {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  inviteCode: string;
  isPrivate: boolean;
  isLocked: boolean;
  maxParticipants: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoomWithMembers extends RoomPublic {
  members: RoomMemberPublic[];
  memberCount: number;
}

export interface RoomMemberPublic {
  id: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

// --- Video ---
export type VideoProvider = 'YOUTUBE' | 'MP4' | 'HLS';

export interface VideoPublic {
  id: string;
  roomId: string;
  url: string;
  title: string | null;
  provider: VideoProvider;
  duration: number | null;
  thumbnail: string | null;
  isActive: boolean;
  createdAt: string;
  addedBy: {
    id: string;
    username: string;
  };
}

// --- Playback ---
export type PlaybackStatus = 'playing' | 'paused';

export interface PlaybackState {
  roomId: string;
  videoId: string | null;
  videoUrl: string | null;
  videoProvider: VideoProvider | null;
  status: PlaybackStatus;
  position: number;
  playbackRate: number;
  anchorTime: number;
  version: number;
  updatedBy: string | null;
}

export type PlaybackCommandType = 'play' | 'pause' | 'seek' | 'set-rate' | 'load-video';

export interface PlaybackCommand {
  type: PlaybackCommandType;
  roomId: string;
  expectedVersion: number;
  position?: number;
  playbackRate?: number;
  videoId?: string;
  requestId?: string;
}

// --- Chat ---
export interface ChatMessagePublic {
  id: string;
  roomId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

// --- Presence ---
export interface ParticipantPresence {
  userId: string;
  username: string;
  avatarUrl: string | null;
  isOnline: boolean;
  socketCount: number;
}

// --- API Responses ---
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: PaginationMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

export interface PaginationMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
}

// --- Watch History ---
export interface WatchHistoryEntry {
  id: string;
  videoUrl: string;
  videoTitle: string | null;
  provider: VideoProvider;
  watchedAt: string;
  room: {
    id: string;
    name: string;
  };
}

// --- Drift Correction ---
export interface DriftConfig {
  /** Drift below this (ms) is ignored */
  toleranceMs: number;
  /** Drift above toleranceMs but below seekThresholdMs → gradual rate correction */
  seekThresholdMs: number;
  /** Rate multiplier for gradual correction (e.g., 1.05 to speed up) */
  correctionRate: number;
  /** Duration in ms to apply rate correction before rechecking */
  correctionDurationMs: number;
}

export const DEFAULT_DRIFT_CONFIG: DriftConfig = {
  toleranceMs: 300,
  seekThresholdMs: 1500,
  correctionRate: 1.05,
  correctionDurationMs: 2000,
};

export const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

// =============================================================================
// Application Constants
// =============================================================================

/** Error codes used throughout the application */
export const ErrorCode = {
  // Auth
  AUTH_REQUIRED: 'AUTH_REQUIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  USERNAME_TAKEN: 'USERNAME_TAKEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',

  // Rooms
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_LOCKED: 'ROOM_LOCKED',
  ROOM_FULL: 'ROOM_FULL',
  NOT_ROOM_MEMBER: 'NOT_ROOM_MEMBER',
  ALREADY_ROOM_MEMBER: 'ALREADY_ROOM_MEMBER',
  INVALID_INVITE_CODE: 'INVALID_INVITE_CODE',

  // Authorization
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  OWNER_CANNOT_LEAVE: 'OWNER_CANNOT_LEAVE',

  // Video
  INVALID_VIDEO_URL: 'INVALID_VIDEO_URL',
  VIDEO_UNAVAILABLE: 'VIDEO_UNAVAILABLE',
  VIDEO_NOT_FOUND: 'VIDEO_NOT_FOUND',
  UNSUPPORTED_PROVIDER: 'UNSUPPORTED_PROVIDER',

  // Playback
  STALE_PLAYBACK_VERSION: 'STALE_PLAYBACK_VERSION',
  NO_VIDEO_LOADED: 'NO_VIDEO_LOADED',

  // Socket
  SOCKET_AUTH_FAILED: 'SOCKET_AUTH_FAILED',
  SOCKET_DISCONNECTED: 'SOCKET_DISCONNECTED',

  // General
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  NOT_FOUND: 'NOT_FOUND',
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

/** Redis key patterns */
export const RedisKeys = {
  playback: (roomId: string) => `room:${roomId}:playback` as const,
  presence: (roomId: string) => `room:${roomId}:presence` as const,
  members: (roomId: string) => `room:${roomId}:members` as const,
  userSockets: (userId: string) => `user:${userId}:sockets` as const,
  rateLimitSocket: (userId: string) => `ratelimit:socket:${userId}` as const,
} as const;

/** Session configuration */
export const SESSION_CONFIG = {
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  cookieName: 'wt_session',
} as const;

/** Presence configuration */
export const PRESENCE_CONFIG = {
  heartbeatIntervalMs: 30_000,
  gracePeriodMs: 60_000,
  presenceTtlSeconds: 120,
} as const;

/** Chat configuration */
export const CHAT_CONFIG = {
  maxMessageLength: 2000,
  typingTimeoutMs: 3000,
  messagesPerPage: 50,
} as const;

/** Room configuration */
export const ROOM_CONFIG = {
  maxParticipants: 50,
  minParticipants: 2,
  inviteCodeLength: 8,
} as const;









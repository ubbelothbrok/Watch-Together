import { z } from 'zod';

// =============================================================================
// Auth Schemas
// =============================================================================
export const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(32, 'Username must be at most 32 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username can only contain letters, numbers, hyphens and underscores'),
  email: z.string().email('Invalid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// =============================================================================
// Room Schemas
// =============================================================================
export const createRoomSchema = z.object({
  name: z
    .string()
    .min(1, 'Room name is required')
    .max(100, 'Room name must be at most 100 characters')
    .trim(),
  isPrivate: z.boolean().default(false),
  maxParticipants: z.number().int().min(2).max(50).default(10),
});

export const joinRoomSchema = z.object({
  inviteCode: z
    .string()
    .min(1, 'Invite code is required')
    .max(16, 'Invalid invite code'),
});

export const updateRoomSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  isPrivate: z.boolean().optional(),
  isLocked: z.boolean().optional(),
  maxParticipants: z.number().int().min(2).max(50).optional(),
});

// =============================================================================
// Video Schemas
// =============================================================================
export const addVideoSchema = z.object({
  url: z.string().url('Invalid URL').max(2048),
});

// =============================================================================
// Chat Schemas
// =============================================================================
export const sendMessageSchema = z.object({
  content: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message must be at most 2000 characters')
    .trim(),
});

// =============================================================================
// Playback Schemas
// =============================================================================
export const playbackCommandSchema = z.object({
  type: z.enum(['play', 'pause', 'seek', 'set-rate', 'load-video']),
  roomId: z.string().uuid(),
  expectedVersion: z.number().int().min(0),
  position: z.number().min(0).optional(),
  playbackRate: z.number().min(0.25).max(4).optional(),
  videoId: z.string().uuid().optional(),
  requestId: z.string().max(64).optional(),
});

// =============================================================================
// User Update Schemas
// =============================================================================
export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  avatarUrl: z.string().url().max(512).nullable().optional(),
});

// =============================================================================
// Pagination Schema
// =============================================================================
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});

// --- Inferred types ---
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type JoinRoomInput = z.infer<typeof joinRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
export type AddVideoInput = z.infer<typeof addVideoSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type PlaybackCommandInput = z.infer<typeof playbackCommandSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;

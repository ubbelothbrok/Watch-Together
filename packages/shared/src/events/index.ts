// =============================================================================
// Socket.IO Event Definitions
// Shared between frontend and backend – single source of truth.
// =============================================================================

import type {
  PlaybackCommand,
  PlaybackState,
  ChatMessagePublic,
  ParticipantPresence,
  RoomMemberPublic,
  VideoPublic,
} from '../types/index.js';

// --- Room Events ---
export interface RoomJoinPayload {
  roomId: string;
}

export interface RoomJoinedPayload {
  roomId: string;
  playbackState: PlaybackState;
  members: RoomMemberPublic[];
  activeVideo: VideoPublic | null;
}

export interface RoomMemberJoinedPayload {
  roomId: string;
  member: RoomMemberPublic;
}

export interface RoomMemberLeftPayload {
  roomId: string;
  userId: string;
  username: string;
}

export interface RoomErrorPayload {
  roomId: string;
  code: string;
  message: string;
}

// --- Chat Events ---
export interface ChatSendPayload {
  roomId: string;
  content: string;
}

export interface ChatTypingPayload {
  roomId: string;
}

export interface ChatTypingUpdatePayload {
  roomId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}

// --- Playback Events ---
export interface PlaybackUpdatePayload {
  state: PlaybackState;
}

export interface PlaybackSyncRequestPayload {
  roomId: string;
}

export interface PlaybackSyncResponsePayload {
  state: PlaybackState;
}

export interface PlaybackErrorPayload {
  roomId: string;
  code: string;
  message: string;
  currentState?: PlaybackState;
}

// --- Presence Events ---
export interface PresenceOnlinePayload {
  roomId: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
}

export interface PresenceOfflinePayload {
  roomId: string;
  userId: string;
  username: string;
}

export interface PresenceListPayload {
  roomId: string;
  participants: ParticipantPresence[];
}

// =============================================================================
// Typed event maps for Socket.IO
// =============================================================================

/** Events that the CLIENT sends TO the server */
export interface ClientToServerEvents {
  'room:join': (payload: RoomJoinPayload, ack: (response: RoomJoinedPayload | RoomErrorPayload) => void) => void;
  'room:leave': (payload: RoomJoinPayload) => void;

  'playback:command': (payload: PlaybackCommand, ack: (response: PlaybackUpdatePayload | PlaybackErrorPayload) => void) => void;
  'playback:sync-request': (payload: PlaybackSyncRequestPayload) => void;

  'chat:send': (payload: ChatSendPayload, ack: (response: { success: boolean; message?: ChatMessagePublic; error?: string }) => void) => void;
  'chat:typing': (payload: ChatTypingPayload) => void;

  'presence:heartbeat': () => void;
}

/** Events that the SERVER sends TO the client */
export interface ServerToClientEvents {
  'room:joined': (payload: RoomJoinedPayload) => void;
  'room:member-joined': (payload: RoomMemberJoinedPayload) => void;
  'room:member-left': (payload: RoomMemberLeftPayload) => void;
  'room:state': (payload: RoomJoinedPayload) => void;
  'room:error': (payload: RoomErrorPayload) => void;

  'playback:update': (payload: PlaybackUpdatePayload) => void;
  'playback:sync-response': (payload: PlaybackSyncResponsePayload) => void;
  'playback:error': (payload: PlaybackErrorPayload) => void;

  'chat:message': (payload: ChatMessagePublic) => void;
  'chat:typing-update': (payload: ChatTypingUpdatePayload) => void;

  'presence:online': (payload: PresenceOnlinePayload) => void;
  'presence:offline': (payload: PresenceOfflinePayload) => void;
  'presence:list': (payload: PresenceListPayload) => void;
}

/** Socket data attached to authenticated sockets */
export interface SocketData {
  userId: string;
  username: string;
  avatarUrl: string | null;
  sessionId: string;
}

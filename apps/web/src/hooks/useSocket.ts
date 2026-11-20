'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PlaybackState,
  PlaybackCommand,
  ChatMessagePublic,
  RoomMemberPublic,
  VideoPublic,
  DEFAULT_DRIFT_CONFIG,
} from '@watch-together/shared';

const WS_URL = process.env['NEXT_PUBLIC_WS_URL'] || 'http://localhost:4000';

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export interface UseSocketOptions {
  roomId: string;
  onPlaybackUpdate?: (state: PlaybackState) => void;
  onChatMessage?: (msg: ChatMessagePublic) => void;
  onMemberJoined?: (member: RoomMemberPublic) => void;
  onMemberLeft?: (userId: string, username: string) => void;
  onPresenceOnline?: (userId: string, username: string) => void;
  onPresenceOffline?: (userId: string, username: string) => void;
  onTypingUpdate?: (userId: string, username: string, isTyping: boolean) => void;
}

export function useSocket({
  roomId,
  onPlaybackUpdate,
  onChatMessage,
  onMemberJoined,
  onMemberLeft,
  onPresenceOnline,
  onPresenceOffline,
  onTypingUpdate,
}: UseSocketOptions) {
  const socketRef = useRef<AppSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [playbackState, setPlaybackState] = useState<PlaybackState | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoPublic | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Initialize Socket connection
  useEffect(() => {
    if (!roomId) return;

    const socket: AppSocket = io(WS_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setError(null);

      // Join room upon connection / reconnection
      socket.emit('room:join', { roomId }, (response) => {
        if ('playbackState' in response) {
          setPlaybackState(response.playbackState);
          setActiveVideo(response.activeVideo);
          onPlaybackUpdate?.(response.playbackState);
        } else if ('message' in response) {
          setError(response.message);
        }
      });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('playback:update', (payload) => {
      setPlaybackState(payload.state);
      onPlaybackUpdate?.(payload.state);
    });

    socket.on('playback:error', (payload) => {
      if (payload.currentState) {
        setPlaybackState(payload.currentState);
        onPlaybackUpdate?.(payload.currentState);
      }
    });

    socket.on('chat:message', (msg) => {
      onChatMessage?.(msg);
    });

    socket.on('chat:typing-update', (payload) => {
      onTypingUpdate?.(payload.userId, payload.username, payload.isTyping);
    });

    socket.on('room:member-joined', (payload) => {
      onMemberJoined?.(payload.member);
    });

    socket.on('room:member-left', (payload) => {
      onMemberLeft?.(payload.userId, payload.username);
    });

    socket.on('presence:online', (payload) => {
      onPresenceOnline?.(payload.userId, payload.username);
    });

    socket.on('presence:offline', (payload) => {
      onPresenceOffline?.(payload.userId, payload.username);
    });

    return () => {
      socket.emit('room:leave', { roomId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId]);

  // Send Playback Command with optimistic versioning
  const sendPlaybackCommand = useCallback(
    (type: PlaybackCommand['type'], extra?: { position?: number; playbackRate?: number; videoId?: string }) => {
      if (!socketRef.current || !playbackState) return;

      const command: PlaybackCommand = {
        type,
        roomId,
        expectedVersion: playbackState.version,
        position: extra?.position,
        playbackRate: extra?.playbackRate,
        videoId: extra?.videoId,
      };

      socketRef.current.emit('playback:command', command, (res) => {
        if ('state' in res) {
          setPlaybackState(res.state);
          onPlaybackUpdate?.(res.state);
        }
      });
    },
    [roomId, playbackState, onPlaybackUpdate],
  );

  // Send Chat message
  const sendChatMessage = useCallback(
    (content: string): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!socketRef.current) return resolve(false);
        socketRef.current.emit('chat:send', { roomId, content }, (res) => {
          resolve(res.success);
        });
      });
    },
    [roomId],
  );

  // Send Typing indicator
  const sendTyping = useCallback(() => {
    if (!socketRef.current) return;
    socketRef.current.emit('chat:typing', { roomId });
  }, [roomId]);

  return {
    socket: socketRef.current,
    isConnected,
    playbackState,
    activeVideo,
    error,
    sendPlaybackCommand,
    sendChatMessage,
    sendTyping,
  };
}

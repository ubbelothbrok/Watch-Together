'use client';

import { useState, useEffect, use, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import { VideoPlayer } from '@/components/video/VideoPlayer';
import { useSocket } from '@/hooks/useSocket';
import type { RoomWithMembers, VideoPublic, ChatMessagePublic, PlaybackState, RoomMemberPublic } from '@watch-together/shared';

interface RoomPageProps {
  params: Promise<{ roomId: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { roomId } = use(params);
  const router = useRouter();
  const { user, checkAuth } = useAuthStore();
  const [room, setRoom] = useState<RoomWithMembers | null>(null);
  const [videos, setVideos] = useState<VideoPublic[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoPublic | null>(null);
  const [messages, setMessages] = useState<ChatMessagePublic[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, { username: string; timer: NodeJS.Timeout }>>({});
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'members' | 'queue'>('chat');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const currentPlaybackStateRef = useRef<PlaybackState | null>(null);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Load Room, Videos, and Chat History from REST
  useEffect(() => {
    async function initRoom() {
      try {
        setIsLoading(true);
        const [roomData, videosData, initialMessages] = await Promise.all([
          api.getRoom(roomId),
          api.getRoomVideos(roomId),
          api.getRoomMessages(roomId).catch(() => []),
        ]);
        setRoom(roomData);
        setVideos(videosData);
        setMessages(initialMessages);
        const current = videosData.find((v) => v.isActive) || videosData[0] || null;
        setActiveVideo(current);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load room');
      } finally {
        setIsLoading(false);
      }
    }
    initRoom();
  }, [roomId]);

  // Handle incoming playback update
  const handlePlaybackUpdate = useCallback((newState: PlaybackState) => {
    currentPlaybackStateRef.current = newState;
    if (newState.videoId && (!activeVideo || activeVideo.id !== newState.videoId)) {
      api.getRoomVideos(roomId).then((vids) => {
        setVideos(vids);
        const chosen = vids.find((v) => v.id === newState.videoId) || null;
        if (chosen) setActiveVideo(chosen);
      });
    }
  }, [roomId, activeVideo]);

  // Handle incoming chat message
  const handleChatMessage = useCallback((msg: ChatMessagePublic) => {
    setMessages((prev) => [...prev, msg]);
    setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, []);

  // Handle typing indicator
  const handleTypingUpdate = useCallback((userId: string, username: string, isTyping: boolean) => {
    setTypingUsers((prev) => {
      const copy = { ...prev };
      if (copy[userId]) clearTimeout(copy[userId].timer);

      if (!isTyping) {
        delete copy[userId];
        return copy;
      }

      const timer = setTimeout(() => {
        setTypingUsers((current) => {
          const next = { ...current };
          delete next[userId];
          return next;
        });
      }, 3000);

      copy[userId] = { username, timer };
      return copy;
    });
  }, []);

  // Handle member joined
  const handleMemberJoined = useCallback((member: RoomMemberPublic) => {
    setRoom((prev) => {
      if (!prev) return null;
      if (prev.members.some((m) => m.userId === member.userId)) return prev;
      return {
        ...prev,
        members: [...prev.members, member],
      };
    });
  }, []);

  // Handle member left
  const handleMemberLeft = useCallback((userId: string) => {
    setRoom((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        members: prev.members.filter((m) => m.userId !== userId),
      };
    });
  }, []);

  // Connect Real-Time Socket
  const {
    isConnected,
    playbackState,
    sendPlaybackCommand,
    sendChatMessage,
    sendTyping,
  } = useSocket({
    roomId,
    onPlaybackUpdate: handlePlaybackUpdate,
    onChatMessage: handleChatMessage,
    onTypingUpdate: handleTypingUpdate,
    onMemberJoined: handleMemberJoined,
    onMemberLeft: handleMemberLeft,
  });

  const copyInvite = () => {
    if (!room) return;
    const url = `${window.location.origin}/join?code=${room.inviteCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLeave = async () => {
    if (!room) return;
    try {
      await api.leaveRoom(room.id);
      router.push('/dashboard');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to leave room');
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrlInput.trim()) return;

    try {
      setIsAddingVideo(true);
      const newVideo = await api.addVideo(roomId, { url: videoUrlInput.trim() });
      setVideos((prev) => [newVideo, ...prev]);
      setActiveVideo(newVideo);
      setVideoUrlInput('');

      // Send load-video command through Socket to synchronize everyone
      sendPlaybackCommand('load-video', { videoId: newVideo.id });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to load video URL');
    } finally {
      setIsAddingVideo(false);
    }
  };

  const handleSelectVideo = async (videoId: string) => {
    try {
      const selected = await api.selectVideo(roomId, videoId);
      setActiveVideo(selected);
      setVideos((prev) =>
        prev.map((v) => ({
          ...v,
          isActive: v.id === videoId,
        })),
      );
      // Synchronize through socket
      sendPlaybackCommand('load-video', { videoId });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to select video');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    setChatInput('');
    await sendChatMessage(text);
  };

  const handleChatInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);
    sendTyping();
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-900">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
          <p className="text-sm text-surface-400">Connecting to room...</p>
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface-900 px-4 text-center">
        <div className="card max-w-md">
          <h2 className="text-xl font-bold text-red-400 mb-2">Room Error</h2>
          <p className="text-sm text-surface-300 mb-6">{error || 'Room not found'}</p>
          <Link href="/dashboard" className="btn-primary text-sm">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const typingNames = Object.values(typingUsers).map((u) => u.username);

  return (
    <div className="flex h-screen flex-col bg-surface-950 text-surface-50">
      {/* ─── Room Header ─── */}
      <header className="flex h-14 items-center justify-between border-b border-surface-800 bg-surface-900 px-4">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="flex items-center gap-2 text-surface-400 hover:text-white transition-colors">
            ← <span className="hidden sm:inline font-semibold">Dashboard</span>
          </Link>
          <span className="text-surface-600">|</span>
          <h1 className="text-base font-bold text-white truncate max-w-[200px] sm:max-w-xs md:max-w-md">
            {room.name}
          </h1>
          {room.isLocked && (
            <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-300">
              Locked
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Real-time Connection Indicator */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-red-400 animate-pulse'}`} />
            <span className="text-surface-400">{isConnected ? 'Live' : 'Connecting'}</span>
          </div>

          <button
            onClick={copyInvite}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-700 bg-surface-800 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:border-surface-600 hover:bg-surface-700"
          >
            {copied ? '✓ Copied!' : `Invite (${room.inviteCode})`}
          </button>

          <div className="flex items-center gap-1.5 text-xs text-surface-400">
            <span>{room.members.length} watching</span>
          </div>

          {user && room.ownerId !== user.id && (
            <button
              onClick={handleLeave}
              className="text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              Leave
            </button>
          )}
        </div>
      </header>

      {/* ─── Main Room Grid ─── */}
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Left: Video Player Section */}
        <section className="flex flex-1 flex-col bg-surface-950">
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
            <VideoPlayer
              url={activeVideo ? activeVideo.url : null}
              provider={activeVideo ? activeVideo.provider : null}
              initialPlaying={playbackState?.status === 'playing'}
              initialTime={playbackState?.position ?? 0}
              onPlayCommand={() => sendPlaybackCommand('play')}
              onPauseCommand={() => sendPlaybackCommand('pause')}
              onSeekCommand={(sec) => sendPlaybackCommand('seek', { position: sec })}
              onRateCommand={(rate) => sendPlaybackCommand('set-rate', { playbackRate: rate })}
            />
          </div>

          {/* Video URL Input Bar */}
          <div className="border-t border-surface-800 bg-surface-900 p-3">
            <form onSubmit={handleAddVideo} className="flex gap-2">
              <input
                type="url"
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="Paste video link (YouTube, MP4, HLS)..."
                className="input-field text-sm py-2"
                disabled={isAddingVideo}
              />
              <button
                type="submit"
                disabled={isAddingVideo || !videoUrlInput.trim()}
                className="btn-primary text-sm py-2 px-5 whitespace-nowrap"
              >
                {isAddingVideo ? 'Loading...' : 'Load Video'}
              </button>
            </form>
          </div>
        </section>

        {/* Right: Sidebar */}
        <aside className="flex w-full flex-col border-t border-surface-800 bg-surface-900 lg:w-80 lg:border-l lg:border-t-0">
          {/* Tabs */}
          <div className="flex border-b border-surface-800 text-xs">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-3 font-semibold transition-colors ${activeTab === 'chat' ? 'border-b-2 border-brand-500 text-brand-400' : 'text-surface-400 hover:text-white'}`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('members')}
              className={`flex-1 py-3 font-semibold transition-colors ${activeTab === 'members' ? 'border-b-2 border-brand-500 text-brand-400' : 'text-surface-400 hover:text-white'}`}
            >
              Members ({room.members.length})
            </button>
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex-1 py-3 font-semibold transition-colors ${activeTab === 'queue' ? 'border-b-2 border-brand-500 text-brand-400' : 'text-surface-400 hover:text-white'}`}
            >
              Queue ({videos.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex flex-1 flex-col overflow-hidden">
            {activeTab === 'chat' && (
              <div className="flex flex-1 flex-col justify-between p-4 overflow-hidden">
                {/* Messages List */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  <div className="rounded-lg bg-surface-800/60 p-3 text-xs text-surface-300">
                    <span className="font-semibold text-brand-400">System:</span> Welcome to{' '}
                    <span className="font-medium text-white">{room.name}</span>. Play, pause, or chat — everything is in sync!
                  </div>

                  {messages.map((m) => {
                    const isSelf = user?.id === m.user.id;
                    return (
                      <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-1.5 mb-1 text-[11px] text-surface-400">
                          <span className="font-semibold text-surface-300">{m.user.username}</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div
                          className={`rounded-xl px-3 py-2 text-xs max-w-[85%] break-words ${
                            isSelf ? 'bg-brand-500 text-white' : 'bg-surface-800 text-surface-100'
                          }`}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatBottomRef} />
                </div>

                {/* Typing Indicator */}
                {typingNames.length > 0 && (
                  <div className="py-1 text-[11px] text-brand-400 animate-pulse">
                    {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing...
                  </div>
                )}

                {/* Chat Input */}
                <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={handleChatInputChange}
                    placeholder="Send a message..."
                    className="input-field text-xs py-2"
                  />
                  <button type="submit" disabled={!chatInput.trim()} className="btn-primary text-xs py-2 px-3">
                    Send
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'members' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {room.members.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg bg-surface-800/50 p-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white uppercase">
                        {m.user.username.slice(0, 2)}
                      </div>
                      <span className="text-xs font-medium text-surface-200">{m.user.username}</span>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-surface-400 tracking-wider">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'queue' && (
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {videos.length === 0 ? (
                  <p className="text-center text-xs text-surface-400 py-6">No videos in queue.</p>
                ) : (
                  videos.map((vid) => (
                    <div
                      key={vid.id}
                      onClick={() => handleSelectVideo(vid.id)}
                      className={`cursor-pointer rounded-lg border p-2.5 transition-all ${vid.isActive ? 'border-brand-500 bg-brand-500/10' : 'border-surface-700/60 bg-surface-800/50 hover:border-surface-600'}`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white truncate max-w-[180px]">{vid.title}</span>
                        <span className="text-[10px] rounded px-1.5 py-0.5 bg-surface-700 font-mono text-brand-300">
                          {vid.provider}
                        </span>
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-surface-400">
                        <span>By {vid.addedBy.username}</span>
                        {vid.isActive && <span className="text-emerald-400 font-bold">Now Playing</span>}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

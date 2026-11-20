'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/services/api';
import { useAuthStore } from '@/stores/authStore';
import type { RoomWithMembers } from '@watch-together/shared';

interface RoomPageProps {
  params: Promise<{ roomId: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { roomId } = use(params);
  const router = useRouter();
  const { user, checkAuth } = useAuthStore();
  const [room, setRoom] = useState<RoomWithMembers | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    async function loadRoom() {
      try {
        setIsLoading(true);
        const data = await api.getRoom(roomId);
        setRoom(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load room');
      } finally {
        setIsLoading(false);
      }
    }
    loadRoom();
  }, [roomId]);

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
          {/* Invite Button */}
          <button
            onClick={copyInvite}
            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-700 bg-surface-800 px-3 py-1.5 text-xs font-medium text-surface-200 transition-colors hover:border-surface-600 hover:bg-surface-700"
          >
            {copied ? '✓ Link Copied!' : `Invite (${room.inviteCode})`}
          </button>

          {/* Participant count */}
          <div className="flex items-center gap-1.5 text-xs text-surface-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>{room.members.length} watching</span>
          </div>

          {/* Leave Button */}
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
        <section className="flex flex-1 flex-col bg-surface-900">
          <div className="relative flex flex-1 items-center justify-center bg-black">
            {/* Video Stage Placeholder (Phase 5 will plug the Player here) */}
            <div className="text-center p-8">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-800 border border-surface-700">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M8 5.14v14l11-7-11-7z" fill="#9b77ff" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white">No Video Playing</h3>
              <p className="mt-1 max-w-sm text-sm text-surface-400">
                Paste a YouTube, direct MP4, or HLS stream link below to begin synchronized playback.
              </p>
            </div>
          </div>

          {/* Video Control Bar / URL Bar */}
          <div className="border-t border-surface-800 bg-surface-800/80 p-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Paste video link (YouTube, MP4, HLS)..."
                className="input-field text-sm py-2"
              />
              <button className="btn-primary text-sm py-2 px-5 whitespace-nowrap">
                Load Video
              </button>
            </div>
          </div>
        </section>

        {/* Right: Sidebar (Chat & Participants) */}
        <aside className="flex w-full flex-col border-t border-surface-800 bg-surface-900 lg:w-80 lg:border-l lg:border-t-0">
          {/* Sidebar Tabs */}
          <div className="flex border-b border-surface-800">
            <button className="flex-1 py-3 text-xs font-semibold border-b-2 border-brand-500 text-brand-400">
              Chat
            </button>
            <button className="flex-1 py-3 text-xs font-semibold text-surface-400 hover:text-white transition-colors">
              Members ({room.members.length})
            </button>
          </div>

          {/* Chat Messages Placeholder */}
          <div className="flex flex-1 flex-col justify-end p-4">
            <div className="space-y-3 overflow-y-auto">
              <div className="rounded-lg bg-surface-800/60 p-3 text-xs text-surface-300">
                <span className="font-semibold text-brand-400">System:</span> Welcome to{' '}
                <span className="font-medium text-white">{room.name}</span>. Start typing below to chat!
              </div>
            </div>

            {/* Chat Input */}
            <div className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder="Send a message..."
                className="input-field text-xs py-2"
              />
              <button className="btn-primary text-xs py-2 px-3">
                Send
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

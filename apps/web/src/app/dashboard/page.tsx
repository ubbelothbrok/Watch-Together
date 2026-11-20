'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/services/api';
import { CreateRoomModal } from '@/components/room/CreateRoomModal';
import type { RoomPublic } from '@watch-together/shared';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isInitialized, isLoading, checkAuth, logout } = useAuthStore();
  const [rooms, setRooms] = useState<RoomPublic[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isInitialized && !user && !isLoading) {
      router.push('/login');
    }
  }, [isInitialized, user, isLoading, router]);

  useEffect(() => {
    async function loadUserRooms() {
      if (!user) return;
      try {
        setIsLoadingRooms(true);
        const data = await api.getUserRooms();
        setRooms(data);
      } catch {
        // Fallback
      } finally {
        setIsLoadingRooms(false);
      }
    }
    loadUserRooms();
  }, [user]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-900">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
          <p className="text-sm text-surface-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-surface-900">
      {/* Top Navigation */}
      <header className="border-b border-surface-700/50 bg-surface-800/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 5.14v14l11-7-11-7z" fill="white" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white">WatchTogether</span>
          </Link>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white uppercase">
                {user.username.slice(0, 2)}
              </div>
              <span className="text-sm font-medium text-surface-200">{user.username}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-xs font-medium text-surface-400 hover:text-surface-100 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-white">
              Welcome back, <span className="gradient-text">{user.username}</span>
            </h1>
            <p className="mt-1 text-sm text-surface-400">
              Create a new watch room or join your friends' existing watch party.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsModalOpen(true)}
              className="btn-primary text-sm"
            >
              + Create Room
            </button>
            <Link
              href="/join"
              className="btn-secondary text-sm"
            >
              Join Room
            </Link>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* User's Rooms */}
          <div className="card lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Your Watch Rooms</h3>
              <span className="rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-medium text-brand-300">
                {rooms.length} {rooms.length === 1 ? 'Room' : 'Rooms'}
              </span>
            </div>

            {isLoadingRooms ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-surface-600/60 p-6 text-center">
                <p className="text-sm text-surface-400">You haven't created or joined any rooms yet.</p>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-3 text-xs font-semibold text-brand-400 hover:text-brand-300"
                >
                  Start your first Watch Party →
                </button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {rooms.map((room) => (
                  <Link
                    key={room.id}
                    href={`/room/${room.id}`}
                    className="group rounded-xl border border-surface-600/60 bg-surface-800/80 p-4 transition-all hover:border-brand-500/50 hover:bg-surface-800"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-white group-hover:text-brand-300 transition-colors truncate">
                        {room.name}
                      </h4>
                      {room.isLocked && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
                          Locked
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-surface-400">
                      <span>Code: <code className="text-brand-300 font-mono">{room.inviteCode}</code></span>
                      <span>Enter Room →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Account Overview */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Your Account</h3>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-surface-600/40 pb-2">
                <span className="text-surface-400">Username</span>
                <span className="font-medium text-surface-200">{user.username}</span>
              </div>
              <div className="flex justify-between border-b border-surface-600/40 pb-2">
                <span className="text-surface-400">Email</span>
                <span className="font-medium text-surface-200">{user.email}</span>
              </div>
              <div className="flex justify-between border-b border-surface-600/40 pb-2">
                <span className="text-surface-400">Member since</span>
                <span className="font-medium text-surface-200">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-400">Status</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create Room Modal */}
      <CreateRoomModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}

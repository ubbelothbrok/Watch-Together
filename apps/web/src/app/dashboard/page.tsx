'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isInitialized, isLoading, checkAuth, logout } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (isInitialized && !user && !isLoading) {
      router.push('/login');
    }
  }, [isInitialized, user, isLoading, router]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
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
              onClick={() => alert('Room creation modal will open in Phase 4')}
              className="btn-primary text-sm"
            >
              + Create Room
            </button>
            <button
              onClick={() => alert('Join room modal will open in Phase 4')}
              className="btn-secondary text-sm"
            >
              Join Room
            </button>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Active Rooms Card */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Active Rooms</h3>
              <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-xs font-medium text-brand-300">
                0 Live
              </span>
            </div>
            <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-surface-600/60 p-6 text-center">
              <p className="text-sm text-surface-400">No rooms currently active.</p>
              <button
                onClick={() => alert('Room creation modal will open in Phase 4')}
                className="mt-3 text-xs font-semibold text-brand-400 hover:text-brand-300"
              >
                Start a Watch Party →
              </button>
            </div>
          </div>

          {/* Recent Rooms Card */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Recent Rooms</h3>
            </div>
            <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-surface-600/60 p-6 text-center">
              <p className="text-sm text-surface-400">You haven't joined any rooms yet.</p>
            </div>
          </div>

          {/* Account Overview */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Your Account</h3>
            </div>
            <div className="space-y-3 text-sm">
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
    </div>
  );
}

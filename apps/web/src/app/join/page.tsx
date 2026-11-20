'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/services/api';

export default function JoinPage() {
  const router = useRouter();
  const [inviteCode, setInviteCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // If full URL was pasted, extract the last path segment or query param
    let code = inviteCode.trim();
    if (code.includes('/')) {
      const parts = code.split('/');
      code = parts[parts.length - 1] || code;
    }

    try {
      const room = await api.joinRoom({ inviteCode: code.toUpperCase() });
      router.push(`/room/${room.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to join room. Verify the code.');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 5.14v14l11-7-11-7z" fill="white" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-white">WatchTogether</span>
          </Link>
          <h2 className="mt-6 text-2xl font-bold tracking-tight text-white">Join a Watch Room</h2>
          <p className="mt-2 text-sm text-surface-400">
            Enter the 8-character invitation code or paste the link
          </p>
        </div>

        {/* Join form card */}
        <div className="card mt-8">
          <form onSubmit={handleJoin} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-surface-200">
                Invitation Code or Link
              </label>
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="e.g. 7X8K2M9P"
                className="input-field text-center uppercase tracking-widest font-mono text-lg"
                disabled={isLoading}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full"
            >
              {isLoading ? 'Joining room...' : 'Join Watch Party'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-surface-400">
            Want to start your own room?{' '}
            <Link href="/dashboard" className="font-semibold text-brand-400 hover:text-brand-300">
              Go to Dashboard
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

'use client';

import { PLAYBACK_RATES } from '@watch-together/shared';
import type { PlayerState } from './providers/types';

interface VideoControlsProps {
  state: PlayerState;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  onPlay: () => void;
  onPause: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onPlaybackRateChange: (rate: number) => void;
  onToggleFullscreen: () => void;
}

function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function VideoControls({
  state,
  currentTime,
  duration,
  volume,
  isMuted,
  playbackRate,
  onPlay,
  onPause,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onPlaybackRateChange,
  onToggleFullscreen,
}: VideoControlsProps) {
  const isPlaying = state === 'playing';
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 flex flex-col bg-gradient-to-t from-black/90 via-black/50 to-transparent px-4 pb-3 pt-8 transition-opacity duration-300">
      {/* ─── Seek Bar ─── */}
      <div
        onClick={handleProgressBarClick}
        className="group relative mb-3 h-2 w-full cursor-pointer rounded-full bg-surface-600/60 transition-all hover:h-3"
      >
        <div
          className="h-full rounded-full bg-brand-500 transition-all group-hover:bg-brand-400"
          style={{ width: `${progressPercent}%` }}
        />
        {/* Playhead */}
        <div
          className="absolute top-1/2 -ml-1.5 h-3.5 w-3.5 -translate-y-1/2 scale-0 rounded-full bg-white shadow-md transition-transform group-hover:scale-100"
          style={{ left: `${progressPercent}%` }}
        />
      </div>

      {/* ─── Control Bar ─── */}
      <div className="flex items-center justify-between text-xs text-surface-200">
        {/* Left: Play/Pause, Timestamp */}
        <div className="flex items-center gap-3">
          <button
            onClick={isPlaying ? onPause : onPlay}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-700/80 text-white transition-colors hover:bg-brand-500 hover:text-white"
          >
            {isPlaying ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </button>

          <span className="font-mono text-xs text-surface-300">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        {/* Right: Volume, Speed, Fullscreen */}
        <div className="flex items-center gap-4">
          {/* Volume */}
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleMute}
              className="text-surface-300 transition-colors hover:text-white"
            >
              {isMuted || volume === 0 ? '🔇' : '🔊'}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="h-1 w-16 cursor-pointer rounded-full bg-surface-600 accent-brand-500"
            />
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1">
            <select
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(parseFloat(e.target.value))}
              className="rounded-lg border border-surface-600 bg-surface-800 px-2 py-1 text-xs text-surface-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {PLAYBACK_RATES.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>
          </div>

          {/* Fullscreen Button */}
          <button
            onClick={onToggleFullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-300 transition-colors hover:bg-surface-700 hover:text-white"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

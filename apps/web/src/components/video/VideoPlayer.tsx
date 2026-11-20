'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { VideoProvider } from '@watch-together/shared';
import { createVideoProvider, type IVideoPlayerProvider, type PlayerState } from './providers';
import { VideoControls } from './VideoControls';

interface VideoPlayerProps {
  url: string | null;
  provider: VideoProvider | null;
  initialTime?: number;
  initialPlaying?: boolean;
  onPlayCommand?: () => void;
  onPauseCommand?: () => void;
  onSeekCommand?: (time: number) => void;
  onRateCommand?: (rate: number) => void;
  onLocalTimeUpdate?: (time: number) => void;
}

export function VideoPlayer({
  url,
  provider,
  initialTime = 0,
  initialPlaying = false,
  onPlayCommand,
  onPauseCommand,
  onSeekCommand,
  onRateCommand,
  onLocalTimeUpdate,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<IVideoPlayerProvider | null>(null);

  const [playerState, setPlayerState] = useState<PlayerState>('unstarted');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);

  // Initialize Provider when container and provider type exist
  useEffect(() => {
    if (!containerRef.current || !provider) return;

    // Destroy existing provider instance
    if (providerRef.current) {
      providerRef.current.destroy();
      providerRef.current = null;
    }

    const instance = createVideoProvider(provider);
    providerRef.current = instance;

    instance.initialize(containerRef.current, {
      onReady: () => {
        setIsBuffering(false);
        if (initialPlaying) {
          instance.play().catch(() => {});
        }
      },
      onStateChange: (state) => {
        setPlayerState(state);
        setIsBuffering(state === 'buffering');
      },
      onTimeUpdate: (time) => {
        setCurrentTime(time);
        onLocalTimeUpdate?.(time);
      },
      onDurationChange: (dur) => {
        setDuration(dur);
      },
      onError: (err) => {
        console.error('Player runtime error:', err);
        setIsBuffering(false);
      },
    });

    if (url) {
      instance.load(url, initialTime).catch(console.error);
    }

    return () => {
      instance.destroy();
      providerRef.current = null;
    };
  }, [provider, url]);

  // Handle Play
  const handlePlay = useCallback(() => {
    if (onPlayCommand) {
      onPlayCommand();
    } else {
      providerRef.current?.play();
    }
  }, [onPlayCommand]);

  // Handle Pause
  const handlePause = useCallback(() => {
    if (onPauseCommand) {
      onPauseCommand();
    } else {
      providerRef.current?.pause();
    }
  }, [onPauseCommand]);

  // Handle Seek
  const handleSeek = useCallback(
    (seconds: number) => {
      if (onSeekCommand) {
        onSeekCommand(seconds);
      } else {
        providerRef.current?.seek(seconds);
      }
    },
    [onSeekCommand],
  );

  // Handle Rate Change
  const handleRateChange = useCallback(
    (rate: number) => {
      setPlaybackRate(rate);
      providerRef.current?.setPlaybackRate(rate);
      onRateCommand?.(rate);
    },
    [onRateCommand],
  );

  // Volume
  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    setIsMuted(vol === 0);
    providerRef.current?.setVolume(vol);
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    providerRef.current?.setMuted(next);
  };

  // Fullscreen
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.parentElement?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  if (!url || !provider) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center bg-surface-950">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-surface-700 bg-surface-800">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 5.14v14l11-7-11-7z" fill="#9b77ff" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-white">No Video Loaded</h3>
        <p className="mt-1 max-w-sm text-sm text-surface-400">
          Paste a YouTube, MP4, or HLS stream link below to begin watching with your friends.
        </p>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-black select-none"
    >
      {/* Video Canvas Container */}
      <div ref={containerRef} className="h-full w-full flex items-center justify-center" />

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
        </div>
      )}

      {/* Overlay Controls */}
      <div className={`transition-opacity duration-300 ${isHovered || playerState === 'paused' ? 'opacity-100' : 'opacity-0'}`}>
        <VideoControls
          state={playerState}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          playbackRate={playbackRate}
          onPlay={handlePlay}
          onPause={handlePause}
          onSeek={handleSeek}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onPlaybackRateChange={handleRateChange}
          onToggleFullscreen={handleToggleFullscreen}
        />
      </div>
    </div>
  );
}

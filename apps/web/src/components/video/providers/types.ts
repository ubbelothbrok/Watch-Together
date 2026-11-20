import type { VideoProvider } from '@watch-together/shared';

export type PlayerState = 'unstarted' | 'playing' | 'paused' | 'buffering' | 'ended';

export interface PlayerEvents {
  onReady?: () => void;
  onStateChange?: (state: PlayerState) => void;
  onTimeUpdate?: (currentTime: number) => void;
  onDurationChange?: (duration: number) => void;
  onError?: (error: Error) => void;
}

export interface IVideoPlayerProvider {
  initialize(container: HTMLElement, events: PlayerEvents): Promise<void>;
  load(url: string, startTime?: number): Promise<void>;
  play(): Promise<void>;
  pause(): Promise<void>;
  seek(seconds: number): Promise<void>;
  getCurrentTime(): number;
  getDuration(): number;
  setVolume(volume: number): void; // 0 to 1
  setMuted(muted: boolean): void;
  setPlaybackRate(rate: number): void;
  getPlayerState(): PlayerState;
  destroy(): void;
}

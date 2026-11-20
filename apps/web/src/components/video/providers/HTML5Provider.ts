import type { IVideoPlayerProvider, PlayerEvents, PlayerState } from './types';

export class HTML5Provider implements IVideoPlayerProvider {
  protected videoElement: HTMLVideoElement | null = null;
  protected events: PlayerEvents = {};
  protected state: PlayerState = 'unstarted';

  async initialize(container: HTMLElement, events: PlayerEvents): Promise<void> {
    this.events = events;
    container.innerHTML = '';

    const video = document.createElement('video');
    video.className = 'w-full h-full object-contain';
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    // Event bindings
    video.addEventListener('canplay', () => {
      this.events.onReady?.();
      if (video.duration) this.events.onDurationChange?.(video.duration);
    });

    video.addEventListener('playing', () => {
      this.state = 'playing';
      this.events.onStateChange?.('playing');
    });

    video.addEventListener('pause', () => {
      this.state = 'paused';
      this.events.onStateChange?.('paused');
    });

    video.addEventListener('waiting', () => {
      this.state = 'buffering';
      this.events.onStateChange?.('buffering');
    });

    video.addEventListener('ended', () => {
      this.state = 'ended';
      this.events.onStateChange?.('ended');
    });

    video.addEventListener('timeupdate', () => {
      this.events.onTimeUpdate?.(video.currentTime);
    });

    video.addEventListener('durationchange', () => {
      this.events.onDurationChange?.(video.duration);
    });

    video.addEventListener('error', () => {
      const err = video.error ? new Error(video.error.message) : new Error('Video playback error');
      this.events.onError?.(err);
    });

    container.appendChild(video);
    this.videoElement = video;
  }

  async load(url: string, startTime = 0): Promise<void> {
    if (!this.videoElement) return;
    this.videoElement.src = url;
    if (startTime > 0) {
      this.videoElement.currentTime = startTime;
    }
    this.videoElement.load();
  }

  async play(): Promise<void> {
    if (this.videoElement) {
      await this.videoElement.play();
    }
  }

  async pause(): Promise<void> {
    if (this.videoElement) {
      this.videoElement.pause();
    }
  }

  async seek(seconds: number): Promise<void> {
    if (this.videoElement) {
      this.videoElement.currentTime = seconds;
    }
  }

  getCurrentTime(): number {
    return this.videoElement?.currentTime ?? 0;
  }

  getDuration(): number {
    return this.videoElement?.duration ?? 0;
  }

  setVolume(volume: number): void {
    if (this.videoElement) {
      this.videoElement.volume = Math.max(0, Math.min(1, volume));
    }
  }

  setMuted(muted: boolean): void {
    if (this.videoElement) {
      this.videoElement.muted = muted;
    }
  }

  setPlaybackRate(rate: number): void {
    if (this.videoElement) {
      this.videoElement.playbackRate = rate;
    }
  }

  getPlayerState(): PlayerState {
    return this.state;
  }

  destroy(): void {
    if (this.videoElement) {
      this.videoElement.pause();
      this.videoElement.removeAttribute('src');
      this.videoElement.load();
      this.videoElement.remove();
      this.videoElement = null;
    }
  }
}

import type { IVideoPlayerProvider, PlayerEvents, PlayerState } from './types';

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: () => void;
  }
}

let apiLoadedPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();

  if (!apiLoadedPromise) {
    apiLoadedPromise = new Promise<void>((resolve) => {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        resolve();
      };

      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    });
  }

  return apiLoadedPromise;
}

export class YouTubeProvider implements IVideoPlayerProvider {
  private player: YT.Player | null = null;
  private events: PlayerEvents = {};
  private containerId: string = '';
  private state: PlayerState = 'unstarted';
  private timeUpdateInterval: NodeJS.Timeout | null = null;

  async initialize(container: HTMLElement, events: PlayerEvents): Promise<void> {
    this.events = events;
    await loadYouTubeIframeApi();

    // Create a child target div with unique ID
    const targetDiv = document.createElement('div');
    this.containerId = `yt-player-${Math.random().toString(36).substring(2, 9)}`;
    targetDiv.id = this.containerId;
    container.innerHTML = '';
    container.appendChild(targetDiv);
  }

  async load(url: string, startTime = 0): Promise<void> {
    const videoId = this.extractVideoId(url);
    if (!videoId) {
      this.events.onError?.(new Error('Invalid YouTube URL or ID'));
      return;
    }

    if (this.player) {
      this.player.loadVideoById({
        videoId,
        startSeconds: startTime,
      });
      return;
    }

    await new Promise<void>((resolve) => {
      this.player = new window.YT.Player(this.containerId, {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0, // We render custom unified controls
          disablekb: 1,
          rel: 0,
          modestbranding: 1,
          start: Math.floor(startTime),
        },
        events: {
          onReady: () => {
            this.startTimeTracker();
            this.events.onReady?.();
            resolve();
          },
          onStateChange: (event: YT.OnStateChangeEvent) => {
            this.mapState(event.data);
          },
          onError: (err: YT.OnErrorEvent) => {
            this.events.onError?.(new Error(`YouTube Error code: ${err.data}`));
          },
        },
      });
    });
  }

  private startTimeTracker() {
    if (this.timeUpdateInterval) clearInterval(this.timeUpdateInterval);
    this.timeUpdateInterval = setInterval(() => {
      if (this.player && typeof this.player.getCurrentTime === 'function') {
        const time = this.player.getCurrentTime();
        this.events.onTimeUpdate?.(time);
        const duration = this.player.getDuration();
        if (duration) this.events.onDurationChange?.(duration);
      }
    }, 250);
  }

  private mapState(ytState: number) {
    switch (ytState) {
      case window.YT.PlayerState.PLAYING:
        this.state = 'playing';
        break;
      case window.YT.PlayerState.PAUSED:
        this.state = 'paused';
        break;
      case window.YT.PlayerState.BUFFERING:
        this.state = 'buffering';
        break;
      case window.YT.PlayerState.ENDED:
        this.state = 'ended';
        break;
      default:
        this.state = 'unstarted';
    }
    this.events.onStateChange?.(this.state);
  }

  private extractVideoId(url: string): string | null {
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
    const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] ?? null : null;
  }

  async play(): Promise<void> {
    this.player?.playVideo();
  }

  async pause(): Promise<void> {
    this.player?.pauseVideo();
  }

  async seek(seconds: number): Promise<void> {
    this.player?.seekTo(seconds, true);
  }

  getCurrentTime(): number {
    return this.player?.getCurrentTime?.() ?? 0;
  }

  getDuration(): number {
    return this.player?.getDuration?.() ?? 0;
  }

  setVolume(volume: number): void {
    this.player?.setVolume?.(Math.round(volume * 100));
  }

  setMuted(muted: boolean): void {
    if (muted) this.player?.mute?.();
    else this.player?.unMute?.();
  }

  setPlaybackRate(rate: number): void {
    this.player?.setPlaybackRate?.(rate);
  }

  getPlayerState(): PlayerState {
    return this.state;
  }

  destroy(): void {
    if (this.timeUpdateInterval) {
      clearInterval(this.timeUpdateInterval);
      this.timeUpdateInterval = null;
    }
    try {
      this.player?.destroy();
    } catch {
      // Ignore cleanup error
    }
    this.player = null;
  }
}

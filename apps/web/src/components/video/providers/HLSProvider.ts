import Hls from 'hls.js';
import { HTML5Provider } from './HTML5Provider';

export class HLSProvider extends HTML5Provider {
  private hls: Hls | null = null;

  override async load(url: string, startTime = 0): Promise<void> {
    if (!this.videoElement) return;

    // 1. If HLS.js is supported in this browser
    if (Hls.isSupported()) {
      if (this.hls) {
        this.hls.destroy();
      }

      this.hls = new Hls({
        startPosition: startTime,
        enableWorker: true,
        lowLatencyMode: true,
      });

      this.hls.loadSource(url);
      this.hls.attachMedia(this.videoElement);

      this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
        this.events.onReady?.();
      });

      this.hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              this.hls?.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              this.hls?.recoverMediaError();
              break;
            default:
              this.events.onError?.(new Error(`Fatal HLS stream error: ${data.details}`));
              this.hls?.destroy();
              break;
          }
        }
      });
      return;
    }

    // 2. Native HLS support (e.g. Safari on iOS / macOS)
    if (this.videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      await super.load(url, startTime);
      return;
    }

    this.events.onError?.(new Error('HLS playback is not supported on this browser'));
  }

  override destroy(): void {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
    super.destroy();
  }
}

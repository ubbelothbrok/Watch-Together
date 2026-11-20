import type { VideoProvider } from '@watch-together/shared';
import type { IVideoPlayerProvider } from './types';
import { YouTubeProvider } from './YouTubeProvider';
import { HTML5Provider } from './HTML5Provider';
import { HLSProvider } from './HLSProvider';

export function createVideoProvider(provider: VideoProvider): IVideoPlayerProvider {
  switch (provider) {
    case 'YOUTUBE':
      return new YouTubeProvider();
    case 'HLS':
      return new HLSProvider();
    case 'MP4':
    default:
      return new HTML5Provider();
  }
}

export * from './types';

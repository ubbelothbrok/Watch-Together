import type { VideoProvider } from '@watch-together/shared';
import { AppError } from '../middleware/errorHandler.js';
import { ErrorCode } from '@watch-together/shared';

export interface ParsedVideoUrl {
  provider: VideoProvider;
  canonicalUrl: string;
  youtubeId?: string;
  title?: string;
}

/**
 * Validates a video URL and determines its provider type.
 * Enforces SSRF defenses by rejecting private IP ranges and local hostnames.
 */
export function validateAndParseVideoUrl(rawUrl: string): ParsedVideoUrl {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl.trim());
  } catch {
    throw new AppError(400, ErrorCode.INVALID_VIDEO_URL, 'Malformed URL');
  }

  // Enforce protocol restriction
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    throw new AppError(400, ErrorCode.INVALID_VIDEO_URL, 'Only HTTP and HTTPS URLs are permitted');
  }

  const hostname = parsedUrl.hostname.toLowerCase();

  // SSRF Protection: Deny local hostnames & private IP address ranges
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '::1' ||
    /^10\./.test(hostname) ||
    /^192\.168\./.test(hostname) ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname) ||
    /^169\.254\./.test(hostname)
  ) {
    throw new AppError(400, ErrorCode.INVALID_VIDEO_URL, 'Private network and localhost addresses are forbidden');
  }

  // 1. YouTube Detection
  const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/;
  const ytMatch = rawUrl.match(ytRegex);

  if (ytMatch && ytMatch[1]) {
    const youtubeId = ytMatch[1];
    return {
      provider: 'YOUTUBE',
      canonicalUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
      youtubeId,
    };
  }

  // 2. HLS Manifest (.m3u8)
  if (parsedUrl.pathname.endsWith('.m3u8') || parsedUrl.search.includes('.m3u8')) {
    return {
      provider: 'HLS',
      canonicalUrl: parsedUrl.toString(),
    };
  }

  // 3. Direct MP4 (or WebM)
  if (
    parsedUrl.pathname.endsWith('.mp4') ||
    parsedUrl.pathname.endsWith('.webm') ||
    parsedUrl.pathname.endsWith('.m4v')
  ) {
    return {
      provider: 'MP4',
      canonicalUrl: parsedUrl.toString(),
    };
  }

  throw new AppError(
    400,
    ErrorCode.UNSUPPORTED_PROVIDER,
    'Unsupported video provider. Please provide a YouTube link, an MP4 URL, or an HLS (.m3u8) stream.',
  );
}

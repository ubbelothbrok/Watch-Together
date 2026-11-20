import type { Socket } from 'socket.io';
import { parseCookie } from 'cookie';
import { authService } from '../services/authService.js';
import { SESSION_CONFIG } from '@watch-together/shared';
import { logger } from '../config/logger.js';
import type { SocketData } from '@watch-together/shared';

/**
 * Socket.IO authentication middleware that parses the session cookie from handshake headers.
 */
export async function authSocketMiddleware(
  socket: Socket<any, any, any, SocketData>,
  next: (err?: Error) => void,
): Promise<void> {
  try {
    const cookieHeader = socket.handshake.headers['cookie'];

    if (!cookieHeader) {
      logger.warn('Socket connection rejected: No cookies present');
      return next(new Error('Authentication required'));
    }

    const parsedCookies = parseCookie(cookieHeader);
    const sessionToken = parsedCookies[SESSION_CONFIG.cookieName];

    if (!sessionToken) {
      logger.warn('Socket connection rejected: Session cookie missing');
      return next(new Error('Authentication required'));
    }

    const user = await authService.validateSession(sessionToken);

    // Attach authenticated identity to socket
    socket.data = {
      userId: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      sessionId: sessionToken,
    };

    return next();
  } catch (err: unknown) {
    logger.warn({ err }, 'Socket session verification failed');
    return next(new Error('Invalid or expired session'));
  }
}

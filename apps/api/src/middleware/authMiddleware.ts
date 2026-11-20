import type { Request, Response, NextFunction } from 'express';
import { authService } from '../services/authService.js';
import { SESSION_CONFIG, ErrorCode } from '@watch-together/shared';
import { AppError } from './errorHandler.js';
import type { UserPublic } from '@watch-together/shared';

// Augment Express Request interface with authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: UserPublic;
      sessionToken?: string;
    }
  }
}

/**
 * Authentication middleware that verifies the session cookie.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies[SESSION_CONFIG.cookieName] as string | undefined;

  if (!token) {
    next(new AppError(401, ErrorCode.AUTH_REQUIRED, 'Authentication required to access this resource'));
    return;
  }

  try {
    const user = await authService.validateSession(token);
    req.user = user;
    req.sessionToken = token;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional authentication middleware: populates req.user if a valid session exists.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = req.cookies[SESSION_CONFIG.cookieName] as string | undefined;

  if (!token) {
    next();
    return;
  }

  try {
    const user = await authService.validateSession(token);
    req.user = user;
    req.sessionToken = token;
  } catch {
    // Session invalid or expired – continue as unauthenticated
  }
  next();
}

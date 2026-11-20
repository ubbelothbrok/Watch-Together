import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

/**
 * Attaches a unique request ID to every incoming request.
 * Uses the X-Request-Id header if provided, otherwise generates a UUID.
 */
export function requestId(req: Request, _res: Response, next: NextFunction): void {
  const id = (req.headers['x-request-id'] as string) || randomUUID();
  req.headers['x-request-id'] = id;
  next();
}

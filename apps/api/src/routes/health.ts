import { Router, type Request, type Response } from 'express';
import { prisma } from '../infrastructure/database.js';
import { getRedisClient } from '../infrastructure/redis.js';
import { logger } from '../config/logger.js';

const router: Router = Router();

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: { status: string; latencyMs?: number };
    redis: { status: string; latencyMs?: number };
  };
}

router.get('/health', async (_req: Request, res: Response): Promise<void> => {
  const health: HealthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    services: {
      database: { status: 'unknown' },
      redis: { status: 'unknown' },
    },
  };

  // Check PostgreSQL
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    health.services.database = {
      status: 'connected',
      latencyMs: Date.now() - dbStart,
    };
  } catch (err) {
    logger.error({ err }, 'Health check: database unreachable');
    health.services.database = { status: 'disconnected' };
    health.status = 'degraded';
  }

  // Check Redis
  try {
    const redisStart = Date.now();
    const redis = getRedisClient();
    await redis.ping();
    health.services.redis = {
      status: 'connected',
      latencyMs: Date.now() - redisStart,
    };
  } catch (err) {
    logger.error({ err }, 'Health check: redis unreachable');
    health.services.redis = { status: 'disconnected' };
    health.status = 'degraded';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
});

router.get('/ready', async (_req: Request, res: Response): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const redis = getRedisClient();
    await redis.ping();
    res.status(200).json({ ready: true });
  } catch {
    res.status(503).json({ ready: false });
  }
});

export { router as healthRoutes };

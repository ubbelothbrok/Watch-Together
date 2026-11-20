import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { requestId } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';

export function createApp(): express.Express {
  const app = express();

  // ---------------------------------------------------------------------------
  // Global Middleware
  // ---------------------------------------------------------------------------
  app.use(requestId);

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
    }),
  );

  app.use(
    cors({
      origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  // ---------------------------------------------------------------------------
  // Health Routes (no /api/v1 prefix – infrastructure endpoints)
  // ---------------------------------------------------------------------------
  app.use(healthRoutes);

  // ---------------------------------------------------------------------------
  // API v1 Routes (will be added in subsequent phases)
  // ---------------------------------------------------------------------------
  // app.use('/api/v1', apiRouter);

  // ---------------------------------------------------------------------------
  // Error Handling
  // ---------------------------------------------------------------------------
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

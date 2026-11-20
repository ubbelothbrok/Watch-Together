import express, { Router } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { requestId } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/authRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { roomRoutes } from './routes/roomRoutes.js';
import { videoRoutes } from './routes/videoRoutes.js';
import { chatRoutes } from './routes/chatRoutes.js';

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
  // Security: Rate Limiting
  // ---------------------------------------------------------------------------
  if (env.NODE_ENV !== 'test') {
    const generalLimiter = rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX_REQUESTS,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests from this IP, please try again later.',
        },
      },
    });

    const authLimiter = rateLimit({
      windowMs: 60 * 1000, // 1 minute window
      max: 10, // 10 attempts per minute
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts, please wait a minute.',
        },
      },
    });

    app.use('/api/', generalLimiter);
    app.use('/api/v1/auth/login', authLimiter);
    app.use('/api/v1/auth/register', authLimiter);
  }

  // ---------------------------------------------------------------------------
  // Health Routes (infrastructure endpoints)
  // ---------------------------------------------------------------------------
  app.use(healthRoutes);

  // ---------------------------------------------------------------------------
  // API v1 Routes
  // ---------------------------------------------------------------------------
  const apiV1: Router = Router();
  apiV1.use('/auth', authRoutes);
  apiV1.use('/users', userRoutes);
  apiV1.use('/rooms', roomRoutes);
  apiV1.use('/rooms/:roomId/videos', videoRoutes);
  apiV1.use('/rooms/:roomId/messages', chatRoutes);

  app.use('/api/v1', apiV1);

  // ---------------------------------------------------------------------------
  // Error Handling
  // ---------------------------------------------------------------------------
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

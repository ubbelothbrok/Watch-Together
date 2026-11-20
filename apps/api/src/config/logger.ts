import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  base: {
    service: 'watchtogether-api',
    env: env.NODE_ENV,
  },
  redact: {
    paths: ['req.headers.cookie', 'req.headers.authorization', 'password', 'passwordHash'],
    remove: true,
  },
});

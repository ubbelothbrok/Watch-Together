import Redis from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let redisClient: Redis | null = null;
let redisPub: Redis | null = null;
let redisSub: Redis | null = null;

function createRedisClient(name: string): Redis {
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      const delay = Math.min(times * 100, 3000);
      return delay;
    },
    lazyConnect: true,
  });

  client.on('connect', () => logger.info(`✅ Redis ${name} connected`));
  client.on('error', (err) => logger.error({ err }, `❌ Redis ${name} error`));
  client.on('close', () => logger.warn(`Redis ${name} connection closed`));

  return client;
}

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = createRedisClient('main');
  }
  return redisClient;
}

export function getRedisPub(): Redis {
  if (!redisPub) {
    redisPub = createRedisClient('pub');
  }
  return redisPub;
}

export function getRedisSub(): Redis {
  if (!redisSub) {
    redisSub = createRedisClient('sub');
  }
  return redisSub;
}

export async function connectRedis(): Promise<void> {
  try {
    const client = getRedisClient();
    await client.connect();

    const pub = getRedisPub();
    await pub.connect();

    const sub = getRedisSub();
    await sub.connect();

    logger.info('✅ All Redis connections established');
  } catch (error) {
    logger.error({ error }, '❌ Failed to connect to Redis');
    throw error;
  }
}

export async function disconnectRedis(): Promise<void> {
  const clients = [redisClient, redisPub, redisSub].filter(Boolean);
  await Promise.all(clients.map((c) => c?.quit()));
  redisClient = null;
  redisPub = null;
  redisSub = null;
  logger.info('Redis connections closed');
}

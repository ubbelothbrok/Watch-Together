import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/infrastructure/database.js';
import { connectRedis, disconnectRedis } from '../src/infrastructure/redis.js';

describe('Health and Readiness Endpoints', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
  });

  afterAll(async () => {
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('GET /health should return 200 and healthy status with live postgres and redis', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.services.database.status).toBe('connected');
    expect(res.body.services.redis.status).toBe('connected');
    expect(typeof res.body.services.database.latencyMs).toBe('number');
    expect(typeof res.body.services.redis.latencyMs).toBe('number');
  });

  it('GET /ready should return 200 with ready: true', async () => {
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.ready).toBe(true);
  });

  it('GET /non-existent-route should return 404 with standard error format', async () => {
    const res = await request(app).get('/api/v1/unknown-endpoint');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

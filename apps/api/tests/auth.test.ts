import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase, prisma } from '../src/infrastructure/database.js';
import { connectRedis, disconnectRedis } from '../src/infrastructure/redis.js';

async function cleanDb() {
  await prisma.chatMessage.deleteMany();
  await prisma.video.deleteMany();
  await prisma.watchHistory.deleteMany();
  await prisma.roomMember.deleteMany();
  await prisma.room.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
}

describe('Authentication & User Management Flow', () => {
  const app = createApp();
  let sessionCookie: string = '';

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    await cleanDb();
  });

  afterAll(async () => {
    await cleanDb();
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('POST /api/v1/auth/register should create a user and return session cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'alice_wonder',
        email: 'alice@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.username).toBe('alice_wonder');
    expect(res.body.data.email).toBe('alice@example.com');
    expect(res.body.data.id).toBeDefined();

    // Verify session cookie was set
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies).toBeDefined();
    expect(cookies.some((c: string) => c.includes('wt_session='))).toBe(true);
    sessionCookie = cookies.find((c: string) => c.includes('wt_session='))!;
  });

  it('POST /api/v1/auth/register should reject duplicate email with 409', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'different_user',
        email: 'alice@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('POST /api/v1/auth/register should reject duplicate username with 409', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'alice_wonder',
        email: 'another@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USERNAME_TAKEN');
  });

  it('POST /api/v1/auth/register should reject mismatched passwords with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'bob_builder',
        email: 'bob@example.com',
        password: 'Password123!',
        confirmPassword: 'DifferentPassword123!',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/v1/auth/me should return current user when session cookie is provided', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.username).toBe('alice_wonder');
  });

  it('GET /api/v1/auth/me should return 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  it('PATCH /api/v1/users/me should update user profile', async () => {
    const res = await request(app)
      .patch('/api/v1/users/me')
      .set('Cookie', sessionCookie)
      .send({
        avatarUrl: 'https://example.com/avatar.png',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.avatarUrl).toBe('https://example.com/avatar.png');
  });

  it('POST /api/v1/auth/login should authenticate with valid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('alice@example.com');
    const cookies = res.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c: string) => c.includes('wt_session='))).toBe(true);
  });

  it('POST /api/v1/auth/login should reject invalid password with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'alice@example.com',
        password: 'WrongPassword!',
      });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/v1/auth/logout should clear session and revoke cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', sessionCookie);

    expect(res.status).toBe(200);

    // Verify session was revoked in database
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', sessionCookie);

    expect(meRes.status).toBe(401);
  });
});

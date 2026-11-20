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

describe('Video Queue & Management', () => {
  const app = createApp();
  let ownerCookie: string = '';
  let outsiderCookie: string = '';
  let roomId: string = '';
  let firstVideoId: string = '';
  let secondVideoId: string = '';

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    await cleanDb();

    // 1. Create Room Owner
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'video_host',
        email: 'host@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    ownerCookie = (ownerRes.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.includes('wt_session='),
    )!;

    // 2. Create Outsider
    const outsiderRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'outsider_user',
        email: 'outsider@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    outsiderCookie = (outsiderRes.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.includes('wt_session='),
    )!;

    // 3. Create Room
    const roomRes = await request(app)
      .post('/api/v1/rooms')
      .set('Cookie', ownerCookie)
      .send({
        name: 'Cinema Room',
        isPrivate: false,
      });
    roomId = roomRes.body.data.id;
  });

  afterAll(async () => {
    await cleanDb();
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('POST /videos should add a YouTube video and mark it active as first video', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie)
      .send({
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.provider).toBe('YOUTUBE');
    expect(res.body.data.isActive).toBe(true);
    expect(res.body.data.thumbnail).toContain('dQw4w9WgXcQ');

    firstVideoId = res.body.data.id;
  });

  it('POST /videos should add an MP4 video as queued (not active)', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie)
      .send({
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.provider).toBe('MP4');
    expect(res.body.data.isActive).toBe(false);

    secondVideoId = res.body.data.id;
  });

  it('GET /videos should list all room queued videos', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
  });

  it('POST /videos/:videoId/select should switch active video', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos/${secondVideoId}/select`)
      .set('Cookie', ownerCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(secondVideoId);
    expect(res.body.data.isActive).toBe(true);

    // Verify first video is now inactive
    const listRes = await request(app)
      .get(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie);

    const first = listRes.body.data.find((v: { id: string }) => v.id === firstVideoId);
    expect(first.isActive).toBe(false);
  });

  it('POST /videos should reject SSRF localhost URL with 400', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie)
      .send({
        url: 'http://localhost:8080/internal.mp4',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_VIDEO_URL');
  });

  it('POST /videos should reject private IP URL with 400', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie)
      .send({
        url: 'http://192.168.1.100/video.mp4',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_VIDEO_URL');
  });

  it('POST /videos should reject non-member submission with 403', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', outsiderCookie)
      .send({
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_ROOM_MEMBER');
  });

  it('DELETE /videos/:videoId should remove video from queue', async () => {
    const res = await request(app)
      .delete(`/api/v1/rooms/${roomId}/videos/${firstVideoId}`)
      .set('Cookie', ownerCookie);

    expect(res.status).toBe(200);

    const listRes = await request(app)
      .get(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', ownerCookie);

    expect(listRes.body.data.length).toBe(1);
  });
});

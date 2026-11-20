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

describe('Room Management Lifecycle', () => {
  const app = createApp();
  let ownerCookie: string = '';
  let memberCookie: string = '';
  let ownerId: string = '';
  let memberId: string = '';
  let testRoomId: string = '';
  let inviteCode: string = '';

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    await cleanDb();

    // 1. Register Owner
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'room_owner',
        email: 'owner@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    ownerId = ownerRes.body.data.id;
    ownerCookie = (ownerRes.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.includes('wt_session='),
    )!;

    // 2. Register Member
    const memberRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'room_member',
        email: 'member@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    memberId = memberRes.body.data.id;
    memberCookie = (memberRes.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.includes('wt_session='),
    )!;
  });

  afterAll(async () => {
    await cleanDb();
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('POST /api/v1/rooms should create a room and assign creator as OWNER', async () => {
    const res = await request(app)
      .post('/api/v1/rooms')
      .set('Cookie', ownerCookie)
      .send({
        name: 'Sci-Fi Movie Night',
        isPrivate: false,
        maxParticipants: 5,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Sci-Fi Movie Night');
    expect(res.body.data.inviteCode).toBeDefined();
    expect(res.body.data.inviteCode.length).toBe(8);

    testRoomId = res.body.data.id;
    inviteCode = res.body.data.inviteCode;
  });

  it('GET /api/v1/rooms/:roomId should return room details with member list', async () => {
    const res = await request(app)
      .get(`/api/v1/rooms/${testRoomId}`)
      .set('Cookie', ownerCookie);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(testRoomId);
    expect(res.body.data.members.length).toBe(1);
    expect(res.body.data.members[0].role).toBe('OWNER');
    expect(res.body.data.members[0].userId).toBe(ownerId);
  });

  it('POST /api/v1/rooms/join should allow second user to join via invite code', async () => {
    const res = await request(app)
      .post('/api/v1/rooms/join')
      .set('Cookie', memberCookie)
      .send({ inviteCode });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.members.length).toBe(2);
    expect(res.body.data.members.some((m: { userId: string }) => m.userId === memberId)).toBe(true);
  });

  it('POST /api/v1/rooms/join with invalid code should return 404', async () => {
    const res = await request(app)
      .post('/api/v1/rooms/join')
      .set('Cookie', memberCookie)
      .send({ inviteCode: 'NONEXIST' });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('INVALID_INVITE_CODE');
  });

  it('PATCH /api/v1/rooms/:roomId should update room settings', async () => {
    const res = await request(app)
      .patch(`/api/v1/rooms/${testRoomId}`)
      .set('Cookie', ownerCookie)
      .send({ isLocked: true });

    expect(res.status).toBe(200);
    expect(res.body.data.isLocked).toBe(true);
  });

  it('POST /api/v1/rooms/join should reject joining a locked room with 403', async () => {
    // Register a third user
    const thirdUserRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'late_joiner',
        email: 'late@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    const thirdCookie = (thirdUserRes.headers['set-cookie'] as unknown as string[]).find((c) =>
      c.includes('wt_session='),
    )!;

    const res = await request(app)
      .post('/api/v1/rooms/join')
      .set('Cookie', thirdCookie)
      .send({ inviteCode });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ROOM_LOCKED');
  });

  it('DELETE /api/v1/rooms/:roomId/members/me should reject owner leaving', async () => {
    const res = await request(app)
      .delete(`/api/v1/rooms/${testRoomId}/members/me`)
      .set('Cookie', ownerCookie);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OWNER_CANNOT_LEAVE');
  });

  it('POST /api/v1/rooms/:roomId/transfer-owner should transfer ownership', async () => {
    const res = await request(app)
      .post(`/api/v1/rooms/${testRoomId}/transfer-owner`)
      .set('Cookie', ownerCookie)
      .send({ newOwnerId: memberId });

    expect(res.status).toBe(200);

    // Verify member is now OWNER
    const roomRes = await request(app)
      .get(`/api/v1/rooms/${testRoomId}`)
      .set('Cookie', ownerCookie);

    expect(roomRes.body.data.ownerId).toBe(memberId);
    const newOwnerMember = roomRes.body.data.members.find(
      (m: { userId: string }) => m.userId === memberId,
    );
    expect(newOwnerMember.role).toBe('OWNER');
  });

  it('DELETE /api/v1/rooms/:roomId should allow new owner to delete room', async () => {
    const res = await request(app)
      .delete(`/api/v1/rooms/${testRoomId}`)
      .set('Cookie', memberCookie);

    expect(res.status).toBe(200);

    // Verify room is deleted
    const getRes = await request(app)
      .get(`/api/v1/rooms/${testRoomId}`)
      .set('Cookie', memberCookie);

    expect(getRes.status).toBe(404);
  });
});

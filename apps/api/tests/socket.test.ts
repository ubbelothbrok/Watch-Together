import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createServer, type Server as HttpServer } from 'http';
import { io as ioc, type Socket as ClientSocket } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { initializeSocketIO } from '../src/sockets/index.js';
import { connectDatabase, disconnectDatabase, prisma } from '../src/infrastructure/database.js';
import { connectRedis, disconnectRedis, getRedisClient } from '../src/infrastructure/redis.js';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  PlaybackUpdatePayload,
  ChatMessagePublic,
  RoomJoinedPayload,
} from '@watch-together/shared';

type TypedClientSocket = ClientSocket<ServerToClientEvents, ClientToServerEvents>;

function extractCookie(res: request.Response): string {
  const raw = (res.headers['set-cookie'] as unknown as string[]).find((c) =>
    c.includes('wt_session='),
  );
  if (!raw) return '';
  // Extract just "wt_session=xyz"
  return raw.split(';')[0] || '';
}

async function cleanDb() {
  await prisma.chatMessage.deleteMany();
  await prisma.video.deleteMany();
  await prisma.watchHistory.deleteMany();
  await prisma.roomMember.deleteMany();
  await prisma.room.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  const redis = getRedisClient();
  await redis.flushdb();
}

describe('Real-Time Socket.IO Synchronization & Communication', () => {
  let httpServer: HttpServer;
  let port: number;
  let ownerCookie: string;
  let memberCookie: string;
  let roomId: string;
  let socketA: TypedClientSocket;
  let socketB: TypedClientSocket;

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    await cleanDb();

    // 1. Create HTTP server with Socket.IO
    const app = createApp();
    httpServer = createServer(app);
    initializeSocketIO(httpServer);

    await new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        const address = httpServer.address();
        if (address && typeof address !== 'string') {
          port = address.port;
        }
        resolve();
      });
    });

    // 2. Register Owner & Member via REST
    const ownerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'socket_alice',
        email: 'alice.socket@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    ownerCookie = extractCookie(ownerRes);

    const memberRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'socket_bob',
        email: 'bob.socket@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    memberCookie = extractCookie(memberRes);

    // 3. Create Room via REST
    const roomRes = await request(app)
      .post('/api/v1/rooms')
      .set('Cookie', ownerCookie)
      .send({ name: 'Live Stream Room' });
    roomId = roomRes.body.data.id;

    // 4. Bob joins the room via REST
    await request(app)
      .post('/api/v1/rooms/join')
      .set('Cookie', memberCookie)
      .send({ inviteCode: roomRes.body.data.inviteCode });
  });

  afterAll(async () => {
    socketA?.disconnect();
    socketB?.disconnect();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await cleanDb();
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('should reject unauthenticated socket connection', async () => {
    await expect(
      new Promise<void>((resolve, reject) => {
        const unauthSocket = ioc(`http://localhost:${port}`, {
          transports: ['websocket'],
          reconnection: false,
        });
        unauthSocket.on('connect_error', () => {
          unauthSocket.close();
          resolve();
        });
        unauthSocket.on('connect', () => {
          unauthSocket.close();
          reject(new Error('Should not have connected'));
        });
      }),
    ).resolves.toBeUndefined();
  });

  it('should authenticate sockets with session cookie and connect', async () => {
    socketA = ioc(`http://localhost:${port}`, {
      extraHeaders: { Cookie: ownerCookie },
      transports: ['websocket'],
    });

    socketB = ioc(`http://localhost:${port}`, {
      extraHeaders: { Cookie: memberCookie },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise<void>((resolve, reject) => {
        socketA.on('connect', resolve);
        socketA.on('connect_error', reject);
      }),
      new Promise<void>((resolve, reject) => {
        socketB.on('connect', resolve);
        socketB.on('connect_error', reject);
      }),
    ]);

    expect(socketA.connected).toBe(true);
    expect(socketB.connected).toBe(true);
  });

  it('should join room via room:join and receive initial room state ack', async () => {
    const ackA = await new Promise<RoomJoinedPayload>((resolve) => {
      socketA.emit('room:join', { roomId }, (res) => resolve(res as RoomJoinedPayload));
    });

    expect(ackA.roomId).toBe(roomId);
    expect(ackA.playbackState.status).toBe('paused');
    expect(ackA.playbackState.version).toBe(0);

    const ackB = await new Promise<RoomJoinedPayload>((resolve) => {
      socketB.emit('room:join', { roomId }, (res) => resolve(res as RoomJoinedPayload));
    });

    expect(ackB.roomId).toBe(roomId);
    expect(ackB.playbackState.version).toBe(0);
  });

  it('should synchronize Play command across clients', async () => {
    const playPromiseForB = new Promise<PlaybackUpdatePayload>((resolve) => {
      socketB.once('playback:update', resolve);
    });

    // Alice sends Play command
    socketA.emit('playback:command', {
      type: 'play',
      roomId,
      expectedVersion: 0,
    });

    const updateB = await playPromiseForB;
    expect(updateB.state.status).toBe('playing');
    expect(updateB.state.version).toBe(1);
  });

  it('should synchronize Seek command across clients', async () => {
    const seekPromiseForA = new Promise<PlaybackUpdatePayload>((resolve) => {
      socketA.once('playback:update', resolve);
    });

    // Bob sends Seek command to 45 seconds
    socketB.emit('playback:command', {
      type: 'seek',
      roomId,
      expectedVersion: 1,
      position: 45,
    });

    const updateA = await seekPromiseForA;
    expect(updateA.state.position).toBe(45);
    expect(updateA.state.version).toBe(2);
  });

  it('should reject stale playback version and return error', async () => {
    const ack = await new Promise<any>((resolve) => {
      // Alice sends stale command with expectedVersion: 0 (current is 2)
      socketA.emit(
        'playback:command',
        {
          type: 'pause',
          roomId,
          expectedVersion: 0,
        },
        resolve,
      );
    });

    expect(ack.code).toBe('STALE_PLAYBACK_VERSION');
    expect(ack.currentState).toBeDefined();
    expect(ack.currentState.version).toBe(2);
  });

  it('should deliver real-time chat messages to all peers', async () => {
    const messagePromiseForB = new Promise<ChatMessagePublic>((resolve) => {
      socketB.once('chat:message', resolve);
    });

    // Alice sends chat message
    socketA.emit('chat:send', {
      roomId,
      content: 'Hello Bob! The video is in sync!',
    });

    const msg = await messagePromiseForB;
    expect(msg.content).toBe('Hello Bob! The video is in sync!');
    expect(msg.user.username).toBe('socket_alice');
  });
});

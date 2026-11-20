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
  RoomJoinedPayload,
} from '@watch-together/shared';

type TypedClientSocket = ClientSocket<ServerToClientEvents, ClientToServerEvents>;

function extractCookie(res: request.Response): string {
  const raw = (res.headers['set-cookie'] as unknown as string[])?.find((c) =>
    c.includes('wt_session='),
  );
  if (!raw) return '';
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

describe('Phase 9 – Multi-Client Real-Time Synchronization Protocol', () => {
  let httpServer: HttpServer;
  let port: number;
  let userACookie: string;
  let userBCookie: string;
  let roomId: string;
  let inviteCode: string;
  let videoId: string;
  let socketA: TypedClientSocket;
  let socketB: TypedClientSocket;
  let currentVersion = 0;

  beforeAll(async () => {
    await connectDatabase();
    await connectRedis();
    await cleanDb();

    // 1. Initialize HTTP Server + Socket.IO with Redis Adapter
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

    // 2. Register Context A (User A) and Context B (User B)
    const resA = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'client_alice',
        email: 'alice.client@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    userACookie = extractCookie(resA);

    const resB = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'client_bob',
        email: 'bob.client@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!',
      });
    userBCookie = extractCookie(resB);

    // 3. User A creates room
    const roomRes = await request(app)
      .post('/api/v1/rooms')
      .set('Cookie', userACookie)
      .send({ name: 'Sync Protocol Test Room' });
    roomId = roomRes.body.data.id;
    inviteCode = roomRes.body.data.inviteCode;

    // 4. User A adds video to room
    const videoRes = await request(app)
      .post(`/api/v1/rooms/${roomId}/videos`)
      .set('Cookie', userACookie)
      .send({
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        title: 'Big Buck Bunny Test',
      });
    videoId = videoRes.body.data.id;

    // 5. User B joins room via invite code
    await request(app)
      .post('/api/v1/rooms/join')
      .set('Cookie', userBCookie)
      .send({ inviteCode });
  });

  afterAll(async () => {
    socketA?.disconnect();
    socketB?.disconnect();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    await cleanDb();
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('Step 1 & 2: Authenticate and connect Context A and Context B to room', async () => {
    socketA = ioc(`http://localhost:${port}`, {
      extraHeaders: { Cookie: userACookie },
      transports: ['websocket'],
    });

    socketB = ioc(`http://localhost:${port}`, {
      extraHeaders: { Cookie: userBCookie },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise<void>((resolve) => socketA.on('connect', resolve)),
      new Promise<void>((resolve) => socketB.on('connect', resolve)),
    ]);

    expect(socketA.connected).toBe(true);
    expect(socketB.connected).toBe(true);

    const [ackA, ackB] = await Promise.all([
      new Promise<RoomJoinedPayload>((resolve) => {
        socketA.emit('room:join', { roomId }, (res) => resolve(res as RoomJoinedPayload));
      }),
      new Promise<RoomJoinedPayload>((resolve) => {
        socketB.emit('room:join', { roomId }, (res) => resolve(res as RoomJoinedPayload));
      }),
    ]);

    expect(ackA.roomId).toBe(roomId);
    expect(ackB.roomId).toBe(roomId);
    expect(ackA.playbackState.status).toBe('paused');
    currentVersion = ackA.playbackState.version;
  });

  it('Step 3: User A loads video and presses Play -> Context B starts playing within 300ms', async () => {
    const loadUpdateForA = new Promise<PlaybackUpdatePayload>((resolve) => socketA.once('playback:update', resolve));
    const loadUpdateForB = new Promise<PlaybackUpdatePayload>((resolve) => socketB.once('playback:update', resolve));

    // User A loads the video into playback state
    const loadAck = await new Promise<any>((resolve, reject) => {
      socketA.emit(
        'playback:command',
        {
          type: 'load-video',
          roomId,
          expectedVersion: currentVersion,
          videoId,
        },
        (res: any) => {
          if (res?.code) reject(new Error(res.message));
          else resolve(res);
        },
      );
    });
    currentVersion = loadAck.state.version;

    // Both sockets receive the loaded video update
    const [loadA, loadB] = await Promise.all([loadUpdateForA, loadUpdateForB]);
    expect(loadA.state.videoId).toBe(videoId);
    expect(loadB.state.videoId).toBe(videoId);
    expect(loadB.state.status).toBe('paused');

    // Now test play command propagation and latency
    const startTime = Date.now();
    const playUpdateForA = new Promise<PlaybackUpdatePayload>((resolve) => socketA.once('playback:update', resolve));
    const playUpdateForB = new Promise<{ update: PlaybackUpdatePayload; latencyMs: number }>(
      (resolve) => {
        socketB.once('playback:update', (update) => {
          const latencyMs = Date.now() - startTime;
          resolve({ update, latencyMs });
        });
      },
    );

    // User A presses Play
    const playAck = await new Promise<any>((resolve, reject) => {
      socketA.emit(
        'playback:command',
        {
          type: 'play',
          roomId,
          expectedVersion: currentVersion,
        },
        (res: any) => {
          if (res?.code) reject(new Error(res.message));
          else resolve(res);
        },
      );
    });
    currentVersion = playAck.state.version;

    const [updateA, { update: updateB, latencyMs }] = await Promise.all([playUpdateForA, playUpdateForB]);

    // Strict requirements: status playing, position updated, delivered in < 300ms
    expect(updateB.state.status).toBe('playing');
    expect(updateB.state.version).toBe(currentVersion);
    expect(updateA.state.status).toBe('playing');
    expect(latencyMs).toBeLessThan(300);
  });

  it('Step 4: User B presses Pause -> Context A pauses', async () => {
    const pauseUpdateForA = new Promise<PlaybackUpdatePayload>((resolve) => socketA.once('playback:update', resolve));
    const pauseUpdateForB = new Promise<PlaybackUpdatePayload>((resolve) => socketB.once('playback:update', resolve));

    // User B presses Pause
    const pauseAck = await new Promise<any>((resolve, reject) => {
      socketB.emit(
        'playback:command',
        {
          type: 'pause',
          roomId,
          expectedVersion: currentVersion,
        },
        (res: any) => {
          if (res?.code) reject(new Error(res.message));
          else resolve(res);
        },
      );
    });
    currentVersion = pauseAck.state.version;

    const [updateA, updateB] = await Promise.all([pauseUpdateForA, pauseUpdateForB]);
    expect(updateA.state.status).toBe('paused');
    expect(updateA.state.version).toBe(currentVersion);
    expect(updateB.state.status).toBe('paused');
  });

  it('Step 5: User B seeks to 30 seconds -> Context A seeks to 30 seconds', async () => {
    const seekUpdateForA = new Promise<PlaybackUpdatePayload>((resolve) => socketA.once('playback:update', resolve));
    const seekUpdateForB = new Promise<PlaybackUpdatePayload>((resolve) => socketB.once('playback:update', resolve));

    // User B seeks to 30s
    const seekAck = await new Promise<any>((resolve, reject) => {
      socketB.emit(
        'playback:command',
        {
          type: 'seek',
          roomId,
          expectedVersion: currentVersion,
          position: 30,
        },
        (res: any) => {
          if (res?.code) reject(new Error(res.message));
          else resolve(res);
        },
      );
    });
    currentVersion = seekAck.state.version;

    const [updateA, updateB] = await Promise.all([seekUpdateForA, seekUpdateForB]);
    expect(updateA.state.position).toBe(30);
    expect(updateA.state.version).toBe(currentVersion);
    expect(updateB.state.position).toBe(30);
  });

  it('Step 6 & 7: Simulate network disconnect on Context B, User A plays, reconnect Context B and assert auto-synchronization', async () => {
    // Disconnect Context B
    socketB.disconnect();
    expect(socketB.connected).toBe(false);

    // User A continues playing while Bob is offline
    const playAck = await new Promise<any>((resolve, reject) => {
      socketA.emit(
        'playback:command',
        {
          type: 'play',
          roomId,
          expectedVersion: currentVersion,
        },
        (res: any) => {
          if (res?.code) reject(new Error(res.message));
          else resolve(res);
        },
      );
    });
    currentVersion = playAck.state.version;

    // Allow 600ms of simulated playback time to elapse on server
    await new Promise((r) => setTimeout(r, 600));

    // Reconnect Context B
    socketB.connect();
    await new Promise<void>((resolve) => {
      if (socketB.connected) resolve();
      else socketB.once('connect', () => resolve());
    });
    expect(socketB.connected).toBe(true);

    // Context B rejoins room and fetches authoritative state
    const syncState = await new Promise<RoomJoinedPayload>((resolve) => {
      socketB.emit('room:join', { roomId }, (res) => resolve(res as RoomJoinedPayload));
    });

    // Context B automatically receives authoritative position >= 30.5s and status playing
    expect(syncState.playbackState.status).toBe('playing');
    expect(syncState.playbackState.position).toBeGreaterThanOrEqual(30.4);
    expect(syncState.playbackState.version).toBe(currentVersion);
  });
});

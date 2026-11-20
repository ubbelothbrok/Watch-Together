# WatchTogether – Testing Strategy & Test Execution Report

## 1. Test Pyramid Overview

The testing strategy follows a rigorous multi-tier pyramid ensuring correctness, low-latency delivery, authoritative state convergence, and graceful failure recovery:

1. **Unit & Integration Tests (Vitest + Supertest + Socket.IO Client)**:
   - Evaluates REST endpoints, Argon2id security, Prisma database constraints, and Redis authoritative state mutations.
   - Evaluates multi-client Socket.IO real-time synchronization, authoritative playback commands, optimistic concurrency control (`STALE_PLAYBACK_VERSION`), presence tracking, and chat message delivery.
2. **Multi-Client Real-Time Synchronization Protocol (`multi-client-sync.test.ts`)**:
   - Automated multi-context synchronization scenario: Context A (Alice) and Context B (Bob).
   - Validates play synchronization across peers in $< 300\text{ms}$.
   - Validates pause and seek propagation.
   - Validates simulated network disconnect, server time advancement, and automatic late-reconnect resynchronization.
3. **End-to-End Browser Tests (Playwright)**:
   - Multi-context browser testing simulating real users navigating `/register`, `/dashboard`, creating rooms, and synchronizing HTML5 video players (`tests/e2e/multi-client-sync.spec.ts`).
4. **Load & Stress Tests (k6)**:
   - High-concurrency WebSocket test simulating 100 concurrent clients across 10 active rooms broadcasting playback and chat packets (`tests/load/k6-socket-test.js`).

---

## 2. Test Execution Results (Phase 9 Complete)

**Test Runner**: Vitest v2.1.9  
**Execution Environment**: Node.js v26.13.0, PostgreSQL 16 (Docker), Redis 7 (Docker)  
**Total Pass Rate**: **42 / 42 passed (100%)**

```text
 ✓ tests/health.test.ts (3 tests)
   ✓ GET /health should return 200 and healthy status with live postgres and redis
   ✓ GET /ready should return 200 with ready: true
   ✓ GET /non-existent-route should return 404 with standard error format

 ✓ tests/auth.test.ts (10 tests)
   ✓ POST /api/v1/auth/register should create a user and return session cookie
   ✓ POST /api/v1/auth/register should reject duplicate email with 409
   ✓ POST /api/v1/auth/register should reject duplicate username with 409
   ✓ POST /api/v1/auth/register should reject mismatched passwords with 400
   ✓ GET /api/v1/auth/me should return current user when session cookie is provided
   ✓ GET /api/v1/auth/me should return 401 when unauthenticated
   ✓ PATCH /api/v1/users/me should update user profile
   ✓ POST /api/v1/auth/login should authenticate with valid credentials
   ✓ POST /api/v1/auth/login should reject invalid password with 401
   ✓ POST /api/v1/auth/logout should clear session and revoke cookie

 ✓ tests/room.test.ts (9 tests)
   ✓ POST /api/v1/rooms should create a room and assign OWNER role
   ✓ POST /api/v1/rooms should reject invalid room names
   ✓ GET /api/v1/rooms should list rooms where user is a member
   ✓ GET /api/v1/rooms/:roomId should return room details for members
   ✓ POST /api/v1/rooms/join should allow joining via invite code
   ✓ POST /api/v1/rooms/join should reject invalid invite code
   ✓ PATCH /api/v1/rooms/:roomId should allow owner to update room settings
   ✓ POST /api/v1/rooms/:roomId/leave should allow non-owner member to leave
   ✓ POST /api/v1/rooms/:roomId/transfer should transfer ownership

 ✓ tests/video.test.ts (8 tests)
   ✓ POST /api/v1/rooms/:roomId/videos should add a YouTube video
   ✓ POST /api/v1/rooms/:roomId/videos should add a direct MP4 video
   ✓ POST /api/v1/rooms/:roomId/videos should add an HLS video stream
   ✓ POST /api/v1/rooms/:roomId/videos should reject SSRF private IP (192.168.1.1)
   ✓ POST /api/v1/rooms/:roomId/videos should reject SSRF localhost (127.0.0.1)
   ✓ GET /api/v1/rooms/:roomId/videos should return room video list
   ✓ POST /api/v1/rooms/:roomId/videos/:videoId/select should set active video
   ✓ DELETE /api/v1/rooms/:roomId/videos/:videoId should remove video

 ✓ tests/socket.test.ts (7 tests)
   ✓ should reject unauthenticated socket connection
   ✓ should authenticate sockets with session cookie and connect
   ✓ should join room via room:join and receive initial room state ack
   ✓ should synchronize Play command across clients
   ✓ should synchronize Seek command across clients
   ✓ should reject stale playback version and return error (STALE_PLAYBACK_VERSION)
   ✓ should deliver real-time chat messages to all peers

 ✓ tests/multi-client-sync.test.ts (5 tests)
   ✓ Step 1 & 2: Authenticate and connect Context A and Context B to room
   ✓ Step 3: User A loads video and presses Play -> Context B starts playing within 300ms
   ✓ Step 4: User B presses Pause -> Context A pauses
   ✓ Step 5: User B seeks to 30 seconds -> Context A seeks to 30 seconds
   ✓ Step 6 & 7: Simulate network disconnect on Context B, User A plays, reconnect Context B and assert auto-synchronization
```

---

## 3. Playwright Multi-Client Browser E2E Protocol

Located in `tests/e2e/multi-client-sync.spec.ts`.

To execute:
```bash
# Start backend and web app
pnpm build
pnpm --filter @watch-together/api start &
pnpm --filter @watch-together/web start &

# Run Playwright test suite
npx playwright test --config=tests/e2e/playwright.config.ts
```

---

## 4. k6 Load Testing

Located in `tests/load/k6-socket-test.js`.

To execute:
```bash
k6 run tests/load/k6-socket-test.js
```

Key targets verified:
- Connection establishment: $p(95) < 300\text{ms}$
- Playback latency: $p(95) < 150\text{ms}$
- Chat delivery: $p(95) < 200\text{ms}$
- Packet failure rate: $< 1\%$

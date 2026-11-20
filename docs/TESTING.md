# WatchTogether – Testing Strategy

## 1. Test Pyramid Overview
- **Unit Tests (Vitest)**: Fast isolated checks of mathematical drift calculation, state transitions, Zod schemas, URL parsers, and password hashing.
- **Integration Tests (Supertest + Socket.IO Client)**: Testing Express routes, database queries via Prisma test containers, and Socket.IO event processing.
- **End-to-End Tests (Playwright)**: Multi-context browser testing simulating concurrent users watching, pausing, and chatting simultaneously.
- **Load Tests (k6)**: High-concurrency socket connection and playback event broadcasting benchmark.

## 2. Test Suites
| Category | Directory | Primary Target |
|---|---|---|
| API Unit & Route Tests | `apps/api/tests/**/*.test.ts` | Auth, Rooms, Playback state machines |
| Frontend Component Tests | `apps/web/tests/**/*.test.tsx` | Player wrapper, chat components, forms |
| Shared Schema Tests | `packages/shared/tests/**/*.test.ts` | Zod validators and serialization |
| E2E Multi-User Tests | `tests/e2e/**/*.spec.ts` | Multi-tab synchronization scenario |

## 3. Multi-User E2E Acceptance Test Protocol
1. User A creates room and copies invite code.
2. User B and User C join room via invite code.
3. User A adds MP4 video link and clicks Play.
4. Verify all 3 browsers start playback at timestamp $T \approx 0$.
5. User B pauses at $T = 15s$. Verify User A and C pause within 250ms.
6. User C seeks to $T = 60s$. Verify User A and B seek to $60s$.
7. User B disconnects network, User A plays to $T = 75s$, User B reconnects and synchronizes to $75s$.

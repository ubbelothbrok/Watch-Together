# WatchTogether – Technical Decision Log

This document records significant architectural and technical decisions made during development.

---

## Decision 001: Monorepo with pnpm Workspaces

**Date:** 2026-11-20
**Status:** Accepted

**Context:** Need to share types, schemas, and constants between frontend and backend.

**Decision:** Use a pnpm workspace monorepo with three packages:
- `apps/web` – Next.js frontend
- `apps/api` – Express.js backend
- `packages/shared` – Shared TypeScript types, Zod schemas, constants, and Socket.IO event contracts

**Rationale:**
- Single repository for unified development workflow
- Workspace protocol (`workspace:*`) for local package linking
- No publishing overhead for internal packages
- Type-safe contracts shared across stack boundaries

---

## Decision 002: Session-Based Authentication over JWT

**Date:** 2026-11-20
**Status:** Accepted

**Context:** Need authentication for both REST API and WebSocket connections.

**Decision:** Use server-side sessions stored in the database with secure HTTP-only cookies.

**Rationale:**
- Sessions can be revoked instantly (logout, security events)
- No client-side token storage in localStorage (XSS-resistant)
- HTTP-only cookies prevent JavaScript access
- SameSite and Secure flags provide CSRF protection
- Socket.IO handshake can validate the session cookie
- JWT requires token rotation and blocklist complexity for revocation

---

## Decision 003: Argon2id for Password Hashing

**Date:** 2026-11-20
**Status:** Accepted

**Context:** Need a secure password hashing algorithm.

**Decision:** Use Argon2id via the `argon2` npm package.

**Rationale:**
- Winner of the Password Hashing Competition
- Memory-hard: resistant to GPU/ASIC attacks
- Argon2id variant combines data-dependent and data-independent memory access
- Superior to bcrypt and PBKDF2 for new applications

---

## Decision 004: Backend-Authoritative Playback State

**Date:** 2026-11-20
**Status:** Accepted

**Context:** Need to synchronize video playback across multiple clients.

**Decision:** The server is the single source of truth for playback state. Clients send commands; the server validates, updates state atomically, and broadcasts.

**Rationale:**
- Prevents split-brain issues with conflicting client states
- Server-generated timestamps eliminate client clock skew
- State versioning prevents stale command overwrites
- Deterministic command ordering per room

---

## Decision 005: Redis for Ephemeral State, PostgreSQL for Persistent Data

**Date:** 2026-11-20
**Status:** Accepted

**Context:** Need both fast ephemeral state (playback position, presence) and durable storage (users, rooms, messages).

**Decision:**
- Redis: playback state, online presence, socket coordination
- PostgreSQL: users, rooms, memberships, videos, chat messages, watch history

**Rationale:**
- Playback state changes frequently (sub-second) and doesn't need ACID durability
- Redis provides low-latency reads and atomic operations
- PostgreSQL provides relational integrity for user data
- Clear separation of concerns

---

## Decision 006: Pino for Structured Logging

**Date:** 2026-11-20
**Status:** Accepted

**Decision:** Use Pino for backend logging with pino-pretty in development.

**Rationale:**
- JSON structured output for production log aggregation
- Extremely fast (low overhead in hot paths)
- Built-in redaction for sensitive fields (passwords, cookies)
- Pretty formatting in development for readability

---

## Decision 007: Socket.IO Event Typing Strategy

**Date:** 2026-11-20
**Status:** Accepted

**Decision:** Define all Socket.IO event types in `@watch-together/shared` as `ClientToServerEvents` and `ServerToClientEvents` interfaces.

**Rationale:**
- Single source of truth — no duplicated event definitions
- Full TypeScript type checking on both sides
- IDE autocomplete for event names and payloads
- Breaking changes are caught at compile time

---

## Decision 008: UUID Primary Keys

**Date:** 2026-11-20
**Status:** Accepted

**Decision:** Use UUIDs for all database primary keys.

**Rationale:**
- No sequential enumeration (security)
- Safe for distributed generation
- No coordination needed between services
- Standard format, easy to validate

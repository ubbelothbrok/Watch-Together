# WatchTogether – High-Level Design (HLD)

## 1. System Architecture Diagram

```mermaid
graph TD
    ClientA["Client A (Next.js)"] <--> |HTTPS / WSS| LoadBalancer["Reverse Proxy / Nginx / Cloud"]
    ClientB["Client B (Next.js)"] <--> |HTTPS / WSS| LoadBalancer
    ClientC["Client C (Next.js)"] <--> |HTTPS / WSS| LoadBalancer

    LoadBalancer <--> |REST API / Socket.IO| API1["Backend Node Instance 1"]
    LoadBalancer <--> |REST API / Socket.IO| API2["Backend Node Instance 2"]

    API1 <--> |Pub/Sub & State Cache| Redis[("Redis 7 (Playback, Presence, Socket Adapter)")]
    API2 <--> |Pub/Sub & State Cache| Redis

    API1 <--> |ORM Queries| Postgres[("PostgreSQL 16 (Users, Rooms, Messages, History)")]
    API2 <--> |ORM Queries| Postgres
```

## 2. Core Modules & Responsibilities

| Module | Responsibility | Primary Technologies |
|---|---|---|
| **Web Client (`apps/web`)** | Responsive UI, video player wrappers (YouTube, HTML5, HLS), state synchronization engine, chat interface. | Next.js 15, React 19, Zustand, Tailwind CSS |
| **API Gateway & REST (`apps/api`)** | Authentication, user management, room lifecycle, membership validation, video metadata storage, chat history queries. | Express.js, TypeScript, Zod, Helmet |
| **Real-time Gateway (`apps/api`)** | Socket.IO event processing, handshake auth, playback state serialization, presence tracking, broadcast dispatch. | Socket.IO, @socket.io/redis-adapter |
| **Shared Contracts (`packages/shared`)** | Unified types, Zod schemas, error codes, and Socket.IO client/server event interfaces. | TypeScript, Zod |
| **Persistence (`prisma`)** | Relational schema definitions, migrations, relational integrity. | PostgreSQL, Prisma ORM |
| **Ephemeral Cache (`infrastructure/redis`)** | Real-time playback state caching, presence sets, command mutex/versioning, cluster pub/sub. | Redis (ioredis) |

## 3. Playback Synchronization Model

```mermaid
sequenceDiagram
    autonumber
    actor User as User A (Client)
    participant Socket as Socket.IO Server
    participant Redis as Redis Cache
    participant DB as PostgreSQL
    actor Peers as Peer Clients (B, C)

    User->>Socket: playback:command { type: 'play', roomId, expectedVersion: 3 }
    Socket->>Socket: Authenticate socket & verify RoomMember role
    Socket->>Redis: Atomic fetch & version compare (expectedVersion == currentVersion)
    alt Version Mismatch (Stale)
        Socket-->>User: playback:error { code: 'STALE_PLAYBACK_VERSION', currentState }
    else Valid Command
        Socket->>Socket: Compute current position + update anchorTime + status='playing' + inc(version)
        Socket->>Redis: SET room:{roomId}:playback with new state
        Socket-->>User: Ack { success: true }
        Socket->>Peers: broadcast('playback:update', newState)
        Peers->>Peers: Check local drift & apply seek/rate-correction
    end
```

## 4. Scalability & Fault Tolerance
1. **Stateless Web/API Servers**: REST sessions reside in PostgreSQL (with optional Redis caching); active real-time connections sync across nodes via Redis Pub/Sub adapter.
2. **Authoritative Playback Synchronization**: State resides in Redis key `room:{roomId}:playback`. If an API node crashes, any other node can immediately serve client requests using Redis state.
3. **Graceful Reconnection**: Socket.IO client automatically attempts reconnection with backoff. Upon reconnection, client sends `room:join` and retrieves the fresh authoritative state.

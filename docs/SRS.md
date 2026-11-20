# WatchTogether – Software Requirements Specification (SRS)

## 1. Introduction
### 1.1 Purpose
This document specifies the software requirements for **WatchTogether**, a real-time synchronized video-watching web platform enabling geographically distributed users to watch videos concurrently in shared virtual rooms with sub-second synchronization, integrated real-time chat, and room administration.

### 1.2 Scope
WatchTogether provides:
- Centralized backend-authoritative synchronization for video playback (play, pause, seek, playback rate).
- Multi-provider video playback engine supporting YouTube, direct MP4, and HLS (.m3u8) streams.
- Room lifecycle management: creation, private/public visibility, locking, participant limits, membership roles (Owner, Admin, Member), and cryptographic invitation tokens.
- Real-time communication: room-level text chat, typing indicators, presence tracking, and system notifications.
- Security and reliability: session-based authentication using Argon2id, HTTP-only SameSite cookies, CSRF defenses, SSRF prevention on external URLs, and rate limiting.

## 2. Overall Description
### 2.1 Product Perspective
WatchTogether functions as a modern full-stack web application with a distributed architecture:
- **Client Tier**: Next.js 15, React 19, TypeScript, Tailwind CSS, Zustand, shadcn/ui.
- **Application Tier**: Node.js, Express.js REST API, Socket.IO real-time gateway.
- **Data & Coordination Tier**: PostgreSQL 16 (relational data via Prisma ORM) and Redis 7 (playback state, ephemeral presence, Socket.IO adapter).

### 2.2 User Characteristics
- **Room Owner**: Creates room, configures privacy/locking, can transfer ownership or moderate members.
- **Room Admin**: Granted moderation capabilities (kick members, lock/unlock room).
- **Room Member**: Joins via invitation code/link, chats, selects media, and controls playback.
- **Guest / Late Joiner**: Joins an active room mid-stream and is automatically synchronized to current server playback position without disrupting active viewers.

## 3. Functional Requirements
### 3.1 Authentication & User Management
- **FR-AUTH-001**: User registration with username, email, password (hashed with Argon2id).
- **FR-AUTH-002**: Session authentication with secure HTTP-only cookies (`wt_session`).
- **FR-AUTH-003**: Session invalidation upon explicit logout or expiration (7-day TTL).
- **FR-AUTH-004**: Socket connection authentication using session cookie during handshake.
- **FR-AUTH-005**: Profile retrieval and updates (avatar URL, username).

### 3.2 Room Management
- **FR-ROOM-001**: Room creation with name, privacy setting, and configurable capacity (2-50 participants).
- **FR-ROOM-002**: Cryptographic random 8-character invite code generation.
- **FR-ROOM-003**: Join validation: check if room exists, check locked state, enforce capacity limits.
- **FR-ROOM-004**: Room moderation: kick member, lock/unlock room, transfer ownership.
- **FR-ROOM-005**: Room leave handling: cleanup membership; if owner leaves, ownership must be transferred or room closed.

### 3.3 Media Management & Playback
- **FR-MEDIA-001**: Multi-source support: YouTube URLs/IDs, direct HTTP(S) MP4 video files, HLS manifests.
- **FR-MEDIA-002**: Source validation and SSRF sanitization (rejection of internal IP ranges).
- **FR-SYNC-001**: Backend-authoritative playback state: `status` ('playing'|'paused'), `position` (seconds), `playbackRate`, `anchorTime`, `version`.
- **FR-SYNC-002**: Expected position calculation: `expected = anchor + (now - anchorTime) * rate` when playing.
- **FR-SYNC-003**: Deterministic state transitions with version validation and rejection of stale commands.
- **FR-SYNC-004**: Client drift correction policy (<300ms: no-op, 300-1500ms: rate adjustment, >1500ms: hard seek).
- **FR-SYNC-005**: Late-joining client auto-synchronization on room entry.

### 3.4 Communication & Presence
- **FR-CHAT-001**: Real-time room chat with server-side timestamping and persistent storage.
- **FR-CHAT-002**: Typing indicator broadcast with automated 3-second debounced expiration.
- **FR-CHAT-003**: System announcements for join and leave events.
- **FR-PRES-001**: Multi-socket / multi-tab presence tracking per user with grace-period disconnect handling.

## 4. Non-Functional Requirements
- **NFR-PERF-001**: Synchronization latency below 200ms within typical geographical regions.
- **NFR-SEC-001**: OWASP Top 10 compliance: zero plain-text passwords, SQL injection prevention via Prisma, strict CORS and Helmet security headers.
- **NFR-AVAIL-001**: Horizontally scalable architecture backed by Redis adapter for multi-instance socket clustering.

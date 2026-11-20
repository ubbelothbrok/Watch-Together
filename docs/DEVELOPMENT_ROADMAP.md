# WatchTogether – Development Roadmap

> A phased plan from foundation to production deployment.

---

## Phase 0 – Repository Inspection ✅
- Inspect existing code and environment
- Identify Node.js, package manager, Docker versions
- Determine if starting fresh or extending existing code

## Phase 1 – Documentation ✅ (Partial)
- README.md
- PROJECT_STATUS.md
- DECISIONS.md
- DEVELOPMENT_ROADMAP.md
- Remaining docs will be created iteratively as features are implemented

## Phase 2 – Foundation ✅
- Monorepo with pnpm workspaces
- TypeScript, Prettier configuration
- Docker Compose (PostgreSQL, Redis)
- Prisma schema with all tables
- Shared package (types, schemas, constants, events)
- Express backend with health checks
- Next.js frontend with landing page
- Structured logging, error handling, middleware

## Phase 3 – Authentication 🔜
- Argon2id password hashing
- Session-based auth with secure cookies
- Register / Login / Logout API endpoints
- Auth middleware for protected routes
- Socket handshake authentication
- Login and Register UI pages
- Dashboard page

## Phase 4 – Room Management
- Room CRUD API
- Invite code generation (cryptographically secure)
- Join / Leave room
- Room privacy and locking
- Participant roles (Owner, Admin, Member)
- Ownership transfer
- Room creation modal and join page UI

## Phase 5 – Video Player
- Provider abstraction (IVideoProvider interface)
- YouTube IFrame Player API integration
- HTML5 Video (MP4) provider
- hls.js HLS provider
- Video source URL validation
- Player controls UI

## Phase 6 – Real-Time Synchronization
- Socket.IO server with Redis adapter
- Room join/leave socket events
- Backend-authoritative playback state machine
- Play / Pause / Seek / Speed commands
- State versioning and atomic updates
- Drift correction
- Late join synchronization
- Reconnection handling

## Phase 7 – Communication
- Real-time chat over Socket.IO
- Message persistence in PostgreSQL
- Typing indicators
- Join / Leave notifications
- Emoji reactions
- Chat history pagination

## Phase 8 – Security & Reliability
- Rate limiting (REST + Socket)
- URL validation and SSRF protection
- Input sanitization
- Comprehensive authorization checks
- Security headers audit
- Error boundary components

## Phase 9 – Testing
- Unit tests (Vitest)
- API integration tests (Supertest)
- Socket integration tests
- End-to-end tests (Playwright)
- Load testing (k6)

## Phase 10 – Deployment
- Production Docker configuration
- CI/CD pipeline
- Frontend deployment (Vercel)
- Backend deployment (Railway/Render)
- Database deployment (Neon/Supabase)
- Redis deployment (Upstash)
- Production smoke tests

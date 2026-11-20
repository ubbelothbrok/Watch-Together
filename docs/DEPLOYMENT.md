# WatchTogether – Deployment Guide

## 1. Target Infrastructure
- **Frontend (`apps/web`)**: Vercel or Docker container running Next.js standalone server.
- **Backend (`apps/api`)**: Persistent container on Railway, Render, Fly.io, or VPS with persistent WebSocket support.
- **Database**: Managed PostgreSQL 16 (Neon, Supabase, or AWS RDS).
- **Redis**: Managed Redis 7 with Pub/Sub support (Upstash or Redis Cloud).

## 2. Production Docker Deployment
Both frontend and backend are containerized with multi-stage builds.

```bash
# Build and run complete production stack
docker compose -f docker-compose.prod.yml up --build -d
```

## 3. Environment Variables Checklist
Ensure all production variables are provisioned:
- `DATABASE_URL`: Production PostgreSQL connection string with SSL.
- `REDIS_URL`: Production Redis URL (`rediss://...` with TLS).
- `SESSION_SECRET`: 64-character cryptographically secure secret.
- `CORS_ORIGINS`: Production frontend domain (e.g., `https://watchtogether.app`).
- `NODE_ENV`: `production`.

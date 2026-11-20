# WatchTogether

> Real-time synchronized video-watching platform.

Watch movies and videos together with friends, no matter how far apart you are. Play, pause, and seek in perfect sync — with chat and reactions built right in.

---

## Features

- **Synchronized Playback** – Play, pause, seek, and change speed — everyone stays in sync.
- **Multi-Provider Support** – YouTube, direct MP4 links, and HLS streams.
- **Real-Time Chat** – Message, react, and see who's typing.
- **Room Management** – Create rooms, invite friends, set privacy, lock/unlock.
- **Participant Roles** – Owner, Admin, and Member with scoped permissions.
- **Presence Tracking** – See who's online in real time.
- **Late Join Support** – Join late and auto-sync to the current playback position.
- **Reconnection Handling** – Dropped connections recover gracefully.
- **Responsive Design** – Desktop, tablet, and mobile support.
- **Dark Theme** – Premium dark-themed UI inspired by Spotify, Discord, and Netflix.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Zustand |
| Backend | Node.js, Express.js, TypeScript, Socket.IO |
| Database | PostgreSQL, Prisma ORM |
| Cache / Real-Time | Redis, Socket.IO Redis Adapter |
| Video | HTML5 Video API, hls.js, YouTube IFrame API |
| Testing | Vitest, Supertest, Playwright, k6 |
| DevOps | Docker, Docker Compose |

---

## Prerequisites

- **Node.js** ≥ 20
- **pnpm** ≥ 9
- **Docker** & **Docker Compose**
- **Git**

---

## Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd watch-together

# Copy environment file
cp .env.example .env

# Start PostgreSQL and Redis
docker compose up -d

# Install dependencies
pnpm install

# Generate Prisma client
pnpm db:generate

# Run database migrations
pnpm db:migrate:dev

# Build the shared package
pnpm build:shared

# Start development servers
pnpm dev
```

The frontend runs on **http://localhost:3000** and the API on **http://localhost:4000**.

---

## Project Structure

```text
watch-together/
├── apps/
│   ├── web/          # Next.js frontend
│   └── api/          # Express.js backend
├── packages/
│   └── shared/       # Shared types, schemas, constants, events
├── prisma/           # Database schema and migrations
├── docs/             # Project documentation
├── docker-compose.yml
├── .env.example
└── pnpm-workspace.yaml
```

---

## Development Commands

| Command | Description |
|---|---|
| `pnpm dev` | Start all dev servers |
| `pnpm dev:web` | Start frontend only |
| `pnpm dev:api` | Start backend only |
| `pnpm build` | Build all packages |
| `pnpm lint` | Run linters |
| `pnpm typecheck` | TypeScript type checking |
| `pnpm test` | Run all tests |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate:dev` | Run database migrations |
| `pnpm db:studio` | Open Prisma Studio |
| `pnpm docker:up` | Start Docker services |
| `pnpm docker:down` | Stop Docker services |

---

## Environment Variables

See [`.env.example`](.env.example) for all configuration options.

---

## Documentation

- [Software Requirements Specification](docs/SRS.md)
- [High-Level Design](docs/HLD.md)
- [Low-Level Design](docs/LLD.md)
- [Entity Relationship Diagram](docs/ERD.md)
- [Data Flow Diagram](docs/DFD.md)
- [API Documentation](docs/API.md)
- [Socket Events](docs/SOCKET_EVENTS.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Decisions](docs/DECISIONS.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Project Status](docs/PROJECT_STATUS.md)

---

## License

MIT

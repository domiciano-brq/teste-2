# Setup Guide — ContractIQ

## Prerequisites

- **Node.js 20+** — [https://nodejs.org](https://nodejs.org)
- **npm 10+** — bundled with Node 20
- **Docker Desktop** — [https://docs.docker.com/get-docker/](https://docs.docker.com/get-docker/)
- **Docker Compose v2** — included with Docker Desktop
- **Git** — [https://git-scm.com](https://git-scm.com)

## Clone and Run Locally with Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/domiciano-brq/teste-2.git
cd teste-2
```

### 2. Configure environment variables

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env.local
```

Edit `backend/.env` and fill in the required values:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/contractiq
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-jwt-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

### 3. Start all services with Docker Compose

```bash
docker compose up -d
```

This starts:
- **PostgreSQL 15** on port `5432`
- **Redis 7** on port `6379`
- **Backend (NestJS)** on port `3001`
- **Frontend (Next.js)** on port `3000`

On first start, the backend container automatically runs `prisma migrate deploy` to apply all migrations.

### 4. Verify the setup

```bash
# Health check
curl http://localhost:3001/api/health

# Expected response
# { "status": "ok" }
```

Open [http://localhost:3000](http://localhost:3000) in your browser to access the frontend.

## Run Locally Without Docker (Development Mode)

You still need PostgreSQL and Redis running (via Docker or installed locally).

### Start infrastructure only

```bash
docker compose up -d postgres redis
```

### Backend

```bash
cd backend
npm install
npx prisma migrate deploy
npm run start:dev
```

The backend will be available at [http://localhost:3001](http://localhost:3001).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at [http://localhost:3000](http://localhost:3000).

## Run Tests

### Backend tests

```bash
cd backend
npm test               # Run unit tests
npm run test:cov       # Run with coverage report
npm run test:e2e       # Run end-to-end tests
```

Coverage thresholds are enforced at 80% for branches, functions, lines, and statements.

### Frontend tests

```bash
cd frontend
npm test               # Run Vitest unit tests
npm run test:coverage  # Run with coverage report
```

## Pre-commit Hooks

Husky and lint-staged are configured to run ESLint and Prettier on staged TypeScript files before each commit.

To install hooks after cloning:

```bash
cd backend
npm install
```

The `prepare` script installs husky automatically.

## Troubleshooting

### Port already in use

```bash
# Check which process is using a port (example: 3001)
lsof -i :3001

# Stop all Compose services and remove containers
docker compose down
```

### Database connection refused

Ensure PostgreSQL is running:

```bash
docker compose ps
# postgres service should show status: healthy
```

If not healthy, check logs:

```bash
docker compose logs postgres
```

### Prisma migration errors

If migrations fail on startup, run them manually:

```bash
cd backend
npx prisma migrate deploy
```

To reset the database (destroys all data):

```bash
cd backend
npx prisma migrate reset
```

### Backend fails to start (Redis not ready)

Ensure Redis is running:

```bash
docker compose ps
# redis service should show status: healthy

docker compose logs redis
```

### Clearing Docker volumes (full reset)

```bash
docker compose down -v
docker compose up -d
```

This removes persisted database data and restarts fresh.

### npm install fails

Ensure you are using Node.js 20 or higher:

```bash
node --version
# Should print v20.x.x or higher
```

If using nvm:

```bash
nvm install 20
nvm use 20
```

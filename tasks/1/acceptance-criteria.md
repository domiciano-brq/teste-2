# Acceptance Criteria — US-1: ContractIQ MVP Foundation

## Must Have (MVP Blocker)

### Repository & Structure
- [ ] GitHub repository exists with branch protection on `main`
- [ ] Folder structure created: `/frontend`, `/backend`, `/shared`, `/infra`, `/docs`
- [ ] `.gitignore` excludes node_modules, .env, .DS_Store, logs, build artifacts
- [ ] README.md at repo root with quickstart instructions

### Backend Setup (NestJS)
- [ ] NestJS project initialized in `/backend`
- [ ] TypeScript configured with strict mode
- [ ] Prisma ORM installed and configured
- [ ] PostgreSQL connection established
- [ ] Redis client configured
- [ ] Environment variables via `.env` (12-factor pattern)
- [ ] Logging middleware (Winston or similar)
- [ ] Global error handling middleware
- [ ] `/health` endpoint returns 200 with status

### Frontend Setup (Next.js)
- [ ] Next.js 14 project initialized in `/frontend`
- [ ] TypeScript strict mode enabled
- [ ] Tailwind CSS integrated
- [ ] shadcn/ui components installable and working
- [ ] TanStack Query configured
- [ ] Zustand store example working
- [ ] React Hook Form + Zod setup
- [ ] Basic layout structure present
- [ ] Environment variables configured (.env.local, .env.example)
- [ ] Next.js app starts without errors on `localhost:3000`

### Authentication Foundation
- [ ] Backend: POST `/auth/register` endpoint
  - Accepts: `{ email, password }`
  - Validates email format and password strength
  - Returns 400 if validation fails
  - Creates user record in database
  - Returns access_token (JWT) and refresh_token
  - Returns 409 if email already exists
- [ ] Backend: POST `/auth/login` endpoint
  - Accepts: `{ email, password }`
  - Validates credentials against database
  - Returns 401 if invalid
  - Returns access_token and refresh_token if valid
- [ ] Backend: POST `/auth/refresh` endpoint
  - Accepts refresh_token
  - Returns new access_token
- [ ] Backend: POST `/auth/logout` endpoint
  - Invalidates tokens if needed
  - Returns 200
- [ ] Backend: JWT middleware
  - Validates token signature and expiration
  - Attaches user payload to request
  - Returns 401 if invalid
- [ ] Tokens stored in HTTP-only cookies (frontend) for XSS protection
- [ ] Frontend: Login form component with email/password inputs
- [ ] Frontend: Connects to backend `/auth/login`, handles success/error
- [ ] Frontend: Protected routes middleware redirects to login if not authenticated
- [ ] Frontend: Logout button clears tokens and redirects to login

### Database
- [ ] PostgreSQL runs in docker-compose
- [ ] Prisma migrations folder created
- [ ] Initial schema migration: users table
- [ ] Initial schema migration: organizations table (basic)
- [ ] Initial schema migration: memberships table (basic)
- [ ] Seed script for test data exists and runs
- [ ] Database health check in docker-compose

### Docker & Local Development
- [ ] `docker-compose.yml` orchestrates: PostgreSQL, Redis, backend, frontend
- [ ] `.env.example` documents all required variables
- [ ] `docker compose up` starts all services without errors
- [ ] Health checks defined for each service (ready within 30s)
- [ ] Backend service depends_on PostgreSQL and Redis
- [ ] Frontend service depends_on backend
- [ ] Database migrations run automatically on container startup
- [ ] Volumes configured for database persistence and code hot-reload

### CI/CD
- [ ] GitHub Actions workflow `.github/workflows/ci.yml` created
- [ ] Workflow runs on: push to any branch, PR to main
- [ ] Lint step: ESLint + Prettier check (both frontend and backend)
- [ ] Test step: Jest for backend, Vitest for frontend
- [ ] Coverage report generated and published
- [ ] Build step: Docker image build succeeds
- [ ] Workflow fails if any step fails (gated merge)
- [ ] Workflow shows clear error messages

### Code Quality
- [ ] ESLint configured and no errors/warnings in initial code
- [ ] Prettier configured and applied to all files
- [ ] Pre-commit hook (husky) runs lint and format
- [ ] Backend: 1-2 example unit tests present (passes)
- [ ] Frontend: 1-2 example component tests present (passes)
- [ ] Test coverage report generated (target >= 80%)

### Documentation
- [ ] `/docs/SETUP.md` explains:
  - Prerequisites (Node, Docker version)
  - How to clone and run locally with docker-compose
  - How to run tests
  - Troubleshooting common issues
- [ ] `/docs/ARCHITECTURE.md` explains:
  - High-level architecture diagram (text-based or Figma link)
  - Frontend folder structure and patterns
  - Backend folder structure and modules
  - Database schema overview
  - Tech stack justification
- [ ] `/docs/CONVENTIONS.md` explains:
  - Naming conventions (folders, files, components, functions)
  - Code style guidelines (beyond ESLint/Prettier)
  - Git commit message format
  - Branch naming conventions
  - PR review checklist
- [ ] `/docs/DATABASE.md` explains:
  - Schema (tables, relationships)
  - How to write/run migrations
  - Seed data strategy
- [ ] `/docs/API.md` documents:
  - Auth endpoints with request/response examples
  - Health endpoint
  - Error response format
- [ ] CLAUDE.md updated with:
  - Stack information (Next.js 14, NestJS, PostgreSQL, Redis)
  - Folder structure
  - Available commands (docker-compose up, npm run dev, etc.)
  - Conventions section
  - Links to detailed docs

### Security (Baseline)
- [ ] CORS configured in backend (allowlist localhost:3000 for dev)
- [ ] Passwords hashed with bcrypt (min cost factor 10)
- [ ] JWT secrets not in code (environment variable)
- [ ] .env file not committed (in .gitignore)
- [ ] API keys/secrets handled via environment variables
- [ ] Rate limiting enabled on `/auth/login` (max 5 attempts per minute)
- [ ] Content-Security-Policy headers configured (basic)

## Should Have

- [ ] Example integration test for auth flow (backend)
- [ ] Example E2E test for login flow (frontend)
- [ ] Docker logs easily accessible (for debugging)
- [ ] Development mode with hot reload (frontend + backend)
- [ ] API documentation auto-generated (Swagger/OpenAPI on `/api/docs`)

## Could Have

- [ ] Multi-database support (SQLite for tests, PostgreSQL for dev/prod)
- [ ] Development mail server (Mailhog) in docker-compose
- [ ] Example frontend component library showcase page
- [ ] Makefile for common commands
- [ ] Monorepo tooling (pnpm workspaces, Nx, Turborepo)

## Won't Have (Out of Scope)

- [ ] Google SSO integration
- [ ] Organization creation UI
- [ ] Contract management features
- [ ] AI integration
- [ ] Digital signature
- [ ] Production deployment
- [ ] Advanced monitoring/observability
- [ ] Multi-region setup
- [ ] Comprehensive E2E test suite

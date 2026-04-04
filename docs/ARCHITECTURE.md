# ContractIQ — Architecture Overview

## High-Level System Design

ContractIQ is a multi-tenant B2B SaaS platform for intelligent contract management. The system is divided into three main layers: frontend, backend, and infrastructure.

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js 14)                    │
│    TypeScript, Tailwind CSS, shadcn/ui, TanStack Query      │
│    Zustand, React Hook Form + Zod, Vitest                   │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS / REST API (credentials: include)
                       │ HTTP-only cookies (access_token, refresh_token)
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                  Backend (NestJS)                            │
│  TypeScript, Prisma ORM, PostgreSQL, Redis, BullMQ          │
│  Auth (JWT), Users, Organizations, Contracts, Health        │
└──────────┬───────────────────────────────┬──────────────────┘
           │                               │
    ┌──────▼──────┐                 ┌──────▼──────┐
    │ PostgreSQL  │                 │    Redis    │
    │  (primary   │                 │  (tokens,   │
    │   store)    │                 │   cache,    │
    └─────────────┘                 │   queues)   │
                                    └─────────────┘
```

---

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router — mandatory, not Pages Router)
- **Language**: TypeScript with strict mode (`strict: true`)
- **Styling**: Tailwind CSS + shadcn/ui component library
- **State Management**: Zustand (global state: auth user, notifications)
- **Data Fetching**: TanStack Query (React Query v5)
- **Forms**: React Hook Form + Zod validation
- **Testing**: Vitest + React Testing Library (coverage >= 80%)
- **Linting**: ESLint (`next/core-web-vitals`) + Prettier

### Backend
- **Framework**: NestJS with modular architecture
- **Language**: TypeScript with strict mode
- **ORM**: Prisma (no raw queries without tech lead review)
- **Database**: PostgreSQL 16
- **Caching / Token Store**: Redis 7
- **Job Queue**: BullMQ (async tasks — AI analysis, emails)
- **Real-time**: WebSockets via NestJS Gateway (future US)
- **AI Integration**: OpenAI GPT-4o + LangChain (future US)
- **Testing**: Jest (unit + integration, coverage >= 80%)
- **Linting**: ESLint (`@nestjs/eslint-plugin`) + Prettier

### Infrastructure
- **Local Environment**: Docker Compose (PostgreSQL, Redis, backend, frontend)
- **Containerization**: Docker with multi-stage builds
- **Cloud (future)**: AWS — ECS, RDS, ElastiCache, S3
- **IaC**: Terraform (under `/infra/terraform`)
- **CI/CD**: GitHub Actions
- **Version Control**: Git / GitHub

### External Services (planned by Epic, not in US-1)
- **AI Analysis**: OpenAI API (GPT-4o)
- **Digital Signature**: ICP-Brasil compliant service
- **Payments**: Stripe API
- **Email**: AWS SES
- **Vector Search**: pgvector extension (PostgreSQL)
- **SSO**: Google OAuth 2.0

---

## Folder Structure

```
contractiq/                            # Monorepo root
├── frontend/                          # Next.js 14 Application
│   ├── src/
│   │   ├── app/                       # App Router pages and layouts
│   │   │   ├── layout.tsx             # Root layout (QueryClientProvider, Toaster)
│   │   │   ├── page.tsx               # Root — redirects based on auth state
│   │   │   ├── auth/
│   │   │   │   ├── layout.tsx         # Centered auth layout
│   │   │   │   ├── login/page.tsx     # Renders <LoginForm />
│   │   │   │   └── register/page.tsx  # Renders <RegisterForm />
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx         # Protected layout
│   │   │       └── page.tsx           # Dashboard shell
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── LoginForm.tsx
│   │   │   │   └── RegisterForm.tsx
│   │   │   ├── dashboard/
│   │   │   │   └── Header.tsx         # User email + logout button
│   │   │   └── common/
│   │   │       └── Sidebar.tsx
│   │   ├── hooks/
│   │   │   └── useAuth.ts             # TanStack Query wrapper for /auth/me
│   │   ├── lib/
│   │   │   ├── api.ts                 # Typed fetch wrapper (apiGet, apiPost)
│   │   │   └── queryClient.ts         # QueryClient singleton
│   │   ├── store/
│   │   │   └── authStore.ts           # Zustand: { user, setUser, clearUser }
│   │   ├── types/
│   │   │   └── index.ts               # Shared TypeScript interfaces
│   │   └── middleware.ts              # Edge middleware for route protection
│   ├── __tests__/                     # Vitest component tests
│   ├── public/
│   ├── .env.example
│   ├── .env.local                     # Gitignored
│   ├── next.config.js
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── vitest.config.ts
│   └── package.json
│
├── backend/                           # NestJS Application
│   ├── src/
│   │   ├── main.ts                    # Bootstrap (CORS, cookies, helmet, prefix /api)
│   │   ├── app.module.ts              # Root module
│   │   ├── config/
│   │   │   └── configuration.ts       # Typed config factory
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   │   └── current-user.decorator.ts
│   │   │   ├── filters/
│   │   │   │   └── global-exception.filter.ts
│   │   │   ├── guards/
│   │   │   │   └── jwt-auth.guard.ts
│   │   │   └── interceptors/
│   │   │       └── logging.interceptor.ts
│   │   ├── database/
│   │   │   └── prisma.service.ts
│   │   └── modules/
│   │       ├── auth/
│   │       │   ├── auth.module.ts
│   │       │   ├── auth.controller.ts
│   │       │   ├── auth.service.ts
│   │       │   ├── dto/
│   │       │   │   ├── register.dto.ts
│   │       │   │   ├── login.dto.ts
│   │       │   │   └── refresh.dto.ts
│   │       │   └── strategies/
│   │       │       └── jwt.strategy.ts
│   │       ├── users/
│   │       │   ├── users.module.ts
│   │       │   └── users.service.ts
│   │       └── health/
│   │           ├── health.module.ts
│   │           └── health.controller.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── test/
│   │   └── auth.e2e-spec.ts
│   ├── .env.example
│   ├── .env                           # Gitignored
│   ├── Dockerfile
│   ├── nest-cli.json
│   ├── tsconfig.json
│   └── package.json
│
├── shared/                            # Shared types and constants
│   ├── types/
│   │   ├── auth.ts                    # AuthUser, TokenResponse interfaces
│   │   └── index.ts
│   └── constants/
│       └── index.ts                   # API routes, roles enum
│
├── infra/                             # Infrastructure as Code
│   ├── terraform/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── environments/
│   │       ├── dev.tfvars
│   │       └── prod.tfvars
│   └── docker/
│       └── (Dockerfiles live in backend/ and frontend/ for build context)
│
├── docs/
│   ├── ARCHITECTURE.md                # This file
│   ├── API.md                         # Endpoint reference
│   ├── CONVENTIONS.md                 # Code standards
│   ├── DECISIONS.md                   # Architecture Decision Records
│   ├── DATABASE.md                    # Schema and migrations guide
│   └── SETUP.md                       # Local development guide
│
├── .github/
│   └── workflows/
│       ├── ci.yml                     # CI pipeline (lint, test, build)
│       └── deploy.yml                 # Deployment (future)
│
├── docker-compose.yml                 # Orchestrates all 4 services
├── .gitignore
├── .prettierrc
├── CLAUDE.md
└── README.md
```

---

## Backend Module Breakdown

### AuthModule
Handles all authentication concerns. Self-contained; other modules depend on JWT guard, not on AuthModule directly.

| Component | Responsibility |
|-----------|---------------|
| `AuthController` | HTTP routes: POST /auth/register, /auth/login, /auth/logout, /auth/refresh, GET /auth/me |
| `AuthService` | Business logic: register, login, token generation, refresh token rotation, logout |
| `JwtStrategy` | Passport strategy: reads `access_token` cookie, validates JWT signature and expiry |
| `JwtAuthGuard` | Route guard that invokes JwtStrategy |
| `RegisterDto` | Input validation: `@IsEmail()`, `@MinLength(8)`, `@Matches(password strength regex)` |
| `LoginDto` | Input validation: email and password required |

### UsersModule
Thin service layer for querying user records. Used by AuthModule. No controller in US-1.

### HealthModule
Single `GET /health` endpoint. No authentication. Returns liveness status.

### PrismaService
Singleton that wraps PrismaClient. Injected into any module that needs database access.

---

## Database Schema

```
users
├── id           UUID      PK
├── email        TEXT      UNIQUE NOT NULL
├── passwordHash TEXT      NOT NULL
├── createdAt    TIMESTAMP DEFAULT now()
└── updatedAt    TIMESTAMP

organizations
├── id           UUID      PK
├── name         TEXT      NOT NULL
├── slug         TEXT      UNIQUE NOT NULL
├── createdAt    TIMESTAMP DEFAULT now()
└── updatedAt    TIMESTAMP

memberships
├── id             UUID  PK
├── userId         UUID  FK → users.id
├── organizationId UUID  FK → organizations.id
├── role           ENUM  (OWNER, ADMIN, MEMBER)
└── createdAt      TIMESTAMP
UNIQUE(userId, organizationId)
```

Contracts table is scaffolded in the schema but not populated in US-1 (data model only, no contracts module).

---

## Authentication Flow

```
Register
  Client → POST /api/auth/register { email, password }
  Backend → validate dto → check email uniqueness
          → bcrypt.hash(password, 10)
          → prisma.user.create()
          → sign access_token (15m) + refresh_token (7d)
          → store refresh_token hash in Redis (TTL 7d)
          → set HTTP-only cookies
          → return { access_token, refresh_token, user }

Login
  Client → POST /api/auth/login { email, password }
  Backend → find user by email
          → bcrypt.compare(password, hash)
          → sign tokens → set cookies → return tokens

Authenticated Request
  Client → GET /api/auth/me (cookie: access_token=<jwt>)
  Backend → JwtStrategy reads cookie
          → verifies signature and expiry
          → attaches { id, email } to req.user
          → controller returns user

Token Refresh
  Client → POST /api/auth/refresh { refresh_token }
  Backend → verify signature → check hash in Redis
          → delete old hash → sign new tokens
          → store new hash → set cookies → return tokens

Logout
  Client → POST /api/auth/logout (cookie: access_token=<jwt>)
  Backend → validate token → delete refresh_token from Redis
          → clear cookies → return 200
```

---

## Key Architectural Decisions

### 1. Multi-Tenant Architecture
- Data isolated by `organizationId` at database level
- Row-level queries always include `organizationId` filter (enforced in service layer for US-1; PostgreSQL RLS planned for later)
- Users can belong to multiple organizations via `memberships` table

### 2. Authentication and Token Strategy
- Stateless JWT access tokens (15-minute expiry) — short-lived to limit damage from leakage
- Refresh tokens (7-day expiry) stored as hashed values in Redis — allows server-side invalidation on logout
- HTTP-only cookies — XSS protection; no JavaScript access to tokens
- SameSite=Lax — CSRF mitigation without explicit CSRF tokens for this MVP
- Refresh token rotation — each use issues a new refresh token, old one invalidated

### 3. Strict TypeScript
- `strict: true` in both `frontend/tsconfig.json` and `backend/tsconfig.json`
- No `any` types without explicit comment justification
- DTOs validated with `class-validator` (backend) and Zod (frontend)

### 4. Testing Strategy
- Backend: Jest for unit tests (mock Prisma with `jest-mock-extended`) and integration tests (real PostgreSQL via Docker service in CI)
- Frontend: Vitest + React Testing Library; no real network calls in tests (mock `fetch` or use `msw`)
- Coverage threshold: 80% enforced by Jest `coverageThreshold` and Vitest `coverage.thresholds`
- CI blocks merge if coverage drops below threshold or any test fails

### 5. No Magic Strings
- All API route paths defined as constants in `shared/constants/index.ts`
- Roles defined as enum (`Role.OWNER`, `Role.ADMIN`, `Role.MEMBER`)
- Environment variable keys accessed through typed config service in backend

### 6. Docker Compose Health Checks
- PostgreSQL: `pg_isready` check before backend starts
- Redis: `redis-cli ping` check before backend starts
- Backend: `GET /api/health` check before frontend starts
- All containers must be healthy within 30 seconds

---

## Scaling Considerations (Future US)

### Horizontal Scaling
- Backend: Stateless NestJS instances behind load balancer; Redis handles shared session/token state
- Frontend: Next.js standalone build served by Node; static assets via CDN (CloudFront)
- Database: Primary + read replicas for reporting queries

### Async Processing
- BullMQ workers (separate processes) for AI analysis, PDF OCR, email delivery
- Job retries with exponential backoff configured per queue

### Monitoring (Future)
- Structured JSON logs via Winston → CloudWatch / ELK
- Prometheus metrics endpoint → Grafana dashboards
- APM via DataDog or New Relic

---

## Related Documentation

- **[SETUP.md](./SETUP.md)** — How to run locally, prerequisites, troubleshooting
- **[API.md](./API.md)** — Endpoint reference with request/response examples
- **[CONVENTIONS.md](./CONVENTIONS.md)** — Code style, naming, Git workflow
- **[DATABASE.md](./DATABASE.md)** — Schema, migrations, seed data
- **[DECISIONS.md](./DECISIONS.md)** — Architecture Decision Records (ADRs)

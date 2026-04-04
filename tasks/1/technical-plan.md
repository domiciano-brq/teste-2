# Technical Plan — US-1: ContractIQ MVP Foundation

## Summary

This document defines the technical implementation plan for the ContractIQ MVP foundation. It establishes the monorepo structure, Docker Compose environment, NestJS backend, Next.js 14 frontend, authentication system, database schema, and GitHub Actions CI/CD pipeline. Backend and Frontend developers work in parallel after the monorepo skeleton is scaffolded.

---

## API Contract

### Agentes necessarios
- backend: sim
- frontend: sim

### Endpoints

#### POST /auth/register
- **Descricao:** Creates a new user account. Hashes password with bcrypt, stores user in PostgreSQL, issues access_token and refresh_token as HTTP-only cookies and in the response body.
- **Body:** `{ email: string, password: string }`
- **Resposta 201:** `{ access_token: string, refresh_token: string, user: { id: string, email: string } }`
- **Resposta 400:** `{ error: "Invalid email format" | "Password too weak" | "Missing required field: password", field?: "email" | "password" }`
- **Resposta 409:** `{ error: "Email already registered" }`

#### POST /auth/login
- **Descricao:** Authenticates a user by email and password. Rate-limited to 5 attempts per minute per IP. Sets HTTP-only cookies on success.
- **Body:** `{ email: string, password: string }`
- **Resposta 200:** `{ access_token: string, refresh_token: string, user: { id: string, email: string } }`
- **Resposta 401:** `{ error: "Invalid email or password" }`
- **Resposta 429:** `{ error: "Too many login attempts, try again later" }`

#### POST /auth/refresh
- **Descricao:** Issues a new access_token and rotated refresh_token from a valid refresh_token. Old refresh_token is invalidated.
- **Body:** `{ refresh_token: string }`
- **Resposta 200:** `{ access_token: string, refresh_token: string }`
- **Resposta 401:** `{ error: "Refresh token expired" | "Invalid refresh token" }`

#### POST /auth/logout
- **Descricao:** Requires a valid access_token (HTTP-only cookie). Clears access_token and refresh_token cookies. Invalidates refresh_token in Redis.
- **Body:** N/A
- **Resposta 200:** `{ message: "Logged out successfully" }`
- **Resposta 401:** `{ error: "Missing authentication token" }`

#### GET /auth/me
- **Descricao:** Returns the authenticated user profile. Protected by JWT guard.
- **Body:** N/A
- **Resposta 200:** `{ id: string, email: string, createdAt: string }`
- **Resposta 401:** `{ error: "Missing authentication token" | "Token expired" | "Invalid token signature" }`

#### GET /health
- **Descricao:** Liveness check for the backend service.
- **Body:** N/A
- **Resposta 200:** `{ status: "ok", timestamp: string, uptime: number }`

---

## Dados em memoria (Redis)

```
Key: refresh_token:<userId>:<tokenHash>
Value: "valid"
TTL: 7 days

Key: rate_limit:login:<ip>
Value: <attempt_count>
TTL: 60 seconds (sliding window)
```

---

## Database Schema (Prisma)

```prisma
model User {
  id           String       @id @default(uuid())
  email        String       @unique
  passwordHash String
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt
  memberships  Membership[]
}

model Organization {
  id          String       @id @default(uuid())
  name        String
  slug        String       @unique
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  memberships Membership[]
}

model Membership {
  id             String       @id @default(uuid())
  userId         String
  organizationId String
  role           Role         @default(MEMBER)
  createdAt      DateTime     @default(now())
  user           User         @relation(fields: [userId], references: [id])
  organization   Organization @relation(fields: [organizationId], references: [id])

  @@unique([userId, organizationId])
}

enum Role {
  OWNER
  ADMIN
  MEMBER
}
```

---

## Backend Developer Tasks

### Scope
All tasks are in `/backend`. No frontend involvement.

### Task B-1: NestJS Project Initialization

**Files to create:**
- `backend/package.json` — NestJS core, Passport, JWT, Prisma, bcrypt, class-validator, class-transformer, Winston, Throttler, cookie-parser, @nestjs/config
- `backend/tsconfig.json` — strict mode enabled (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`)
- `backend/nest-cli.json` — source root `src`, compiler options
- `backend/.eslintrc.js` — extends `@nestjs/eslint-plugin`, Prettier
- `backend/.prettierrc` — `{ "singleQuote": true, "trailingComma": "all" }`
- `backend/.env.example` — template for all required variables (see Environment Variables section)

**Commands that must succeed:**
```
cd backend && npm install
npm run build
npm run lint (zero errors)
```

### Task B-2: NestJS Modular Structure

**Files to create:**
- `backend/src/main.ts` — bootstrap with global validation pipe, CORS, cookie-parser, global prefix `/api`
- `backend/src/app.module.ts` — imports ConfigModule, PrismaModule, AuthModule, UsersModule, HealthModule, ThrottlerModule
- `backend/src/config/configuration.ts` — typed config factory reading from `process.env`
- `backend/src/common/filters/global-exception.filter.ts` — catches all exceptions, returns `{ error: string, statusCode: number, timestamp: string }`
- `backend/src/common/interceptors/logging.interceptor.ts` — Winston request/response logging
- `backend/src/common/guards/jwt-auth.guard.ts` — extends AuthGuard('jwt')
- `backend/src/common/decorators/current-user.decorator.ts` — extracts `req.user`

### Task B-3: Prisma ORM Setup

**Files to create:**
- `backend/prisma/schema.prisma` — full schema as defined in Database Schema section above
- `backend/src/database/prisma.service.ts` — extends PrismaClient, implements OnModuleInit/OnModuleDestroy

**Commands that must succeed after DB is running:**
```
cd backend && npx prisma migrate dev --name init
npx prisma generate
npx prisma db seed
```

**Seed file:**
- `backend/prisma/seed.ts` — creates one test user (`test@example.com` / `SecurePass123!`) and one organization

### Task B-4: Auth Module

**Files to create:**
- `backend/src/modules/auth/auth.module.ts`
- `backend/src/modules/auth/auth.controller.ts` — routes: register, login, logout, refresh, me
- `backend/src/modules/auth/auth.service.ts` — register, login, logout, refresh, validateUser, generateTokens
- `backend/src/modules/auth/strategies/jwt.strategy.ts` — reads token from cookie `access_token` or `Authorization: Bearer` header
- `backend/src/modules/auth/dto/register.dto.ts` — class-validator decorators: `@IsEmail()`, `@MinLength(8)`, `@Matches(password regex)`
- `backend/src/modules/auth/dto/login.dto.ts` — same constraints
- `backend/src/modules/auth/dto/refresh.dto.ts`

**Auth service behavior:**
- `register()`: validate dto, check email uniqueness (409 if exists), `bcrypt.hash(password, 10)`, create user, call `generateTokens()`
- `login()`: find user by email, `bcrypt.compare()` (401 on failure or user not found — same message to prevent enumeration), call `generateTokens()`
- `generateTokens()`: sign access_token with 15-minute expiry, sign refresh_token with 7-day expiry, store hashed refresh_token in Redis with TTL 7d
- `refresh()`: validate refresh_token signature and expiry, verify hash exists in Redis, delete old hash, issue new tokens (rotation)
- `logout()`: delete refresh_token hash from Redis, clear cookies

**Cookie configuration:**
```typescript
res.cookie('access_token', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 15 * 60 * 1000, // 15 minutes
});
```

### Task B-5: Health Module

**Files to create:**
- `backend/src/modules/health/health.module.ts`
- `backend/src/modules/health/health.controller.ts` — `GET /health` returns `{ status: 'ok', timestamp, uptime: process.uptime() }`

No authentication required on this endpoint.

### Task B-6: Security Middleware

**Implementation points:**
- Rate limiting via `@nestjs/throttler`: apply `ThrottlerGuard` globally; override for `/auth/login` with `@Throttle({ default: { limit: 5, ttl: 60000 } })`
- CORS in `main.ts`: `origin: process.env.CORS_ORIGIN` (default `http://localhost:3000`), `credentials: true`
- CSRF: For this MVP, CSRF protection is satisfied by HTTP-only cookie + SameSite=Lax policy. Explicit CSRF tokens are out of scope for US-1.
- Content-Security-Policy: set via `helmet()` middleware in `main.ts` — `npm install helmet`

### Task B-7: Backend Unit Tests

**Files to create:**
- `backend/src/modules/auth/auth.service.spec.ts` — minimum 2 passing tests:
  1. `register()` should hash password before storing
  2. `login()` should return 401 when password is wrong
- `backend/src/modules/auth/auth.controller.spec.ts` — minimum 1 passing test

**Test must achieve >= 80% coverage on the auth module.**

### Task B-8: Backend Integration Test

**Files to create:**
- `backend/test/auth.e2e-spec.ts` — uses `@nestjs/testing` + supertest:
  1. `POST /api/auth/register` with valid data returns 201 with tokens
  2. `POST /api/auth/register` with duplicate email returns 409
  3. `POST /api/auth/login` with valid credentials returns 200 with tokens
  4. `POST /api/auth/login` with wrong password returns 401
  5. `GET /api/auth/me` with valid cookie returns 200
  6. `GET /api/auth/me` without cookie returns 401
  7. `GET /api/health` returns 200

---

## Frontend Developer Tasks

### Scope
All tasks are in `/frontend`. API base URL is `http://localhost:3001/api` (or `process.env.NEXT_PUBLIC_API_URL`).

### Task F-1: Next.js 14 Project Initialization

**Files to create:**
- `frontend/package.json` — next@14, react, react-dom, typescript, tailwindcss, @tanstack/react-query, zustand, react-hook-form, zod, @hookform/resolvers
- `frontend/tsconfig.json` — `strict: true`, `baseUrl: "."`, `paths: { "@/*": ["./src/*"] }`
- `frontend/next.config.js` — env passthrough for `NEXT_PUBLIC_API_URL`
- `frontend/.env.example` — `NEXT_PUBLIC_API_URL=http://localhost:3001/api`
- `frontend/.env.local` — actual local values (gitignored)
- `frontend/tailwind.config.ts` — content paths, shadcn/ui theme extension
- `frontend/postcss.config.js`
- `frontend/.eslintrc.json` — extends `next/core-web-vitals`, Prettier
- `frontend/.prettierrc` — same config as backend

**shadcn/ui setup:**
```
npx shadcn-ui@latest init
```
Install components: `button`, `input`, `label`, `form`, `card`, `toast`

**Commands that must succeed:**
```
cd frontend && npm install
npm run build (zero errors)
npm run lint (zero errors)
```

### Task F-2: App Router Structure

**Files to create:**
- `frontend/src/app/layout.tsx` — root layout, QueryClientProvider, Toaster
- `frontend/src/app/page.tsx` — redirects authenticated users to `/dashboard`, others to `/auth/login`
- `frontend/src/app/auth/layout.tsx` — centered layout for auth pages
- `frontend/src/app/auth/login/page.tsx` — renders `<LoginForm />`
- `frontend/src/app/auth/register/page.tsx` — renders `<RegisterForm />` (stub for US-1; can be a link back to login)
- `frontend/src/app/dashboard/layout.tsx` — protected layout, wraps with auth check
- `frontend/src/app/dashboard/page.tsx` — dashboard shell: header with user email + logout button, empty content area
- `frontend/src/middleware.ts` — Next.js edge middleware for route protection

**Middleware logic:**
```typescript
// Protect /dashboard/* routes
// If no access_token cookie, redirect to /auth/login
// If on /auth/* and has valid cookie, redirect to /dashboard
```

### Task F-3: API Client

**Files to create:**
- `frontend/src/lib/api.ts` — base fetch wrapper:
  - base URL from `process.env.NEXT_PUBLIC_API_URL`
  - `credentials: 'include'` (sends cookies)
  - typed response helpers: `apiPost<T>`, `apiGet<T>`
  - error normalization: parse `{ error: string }` from 4XX responses

**Example shape:**
```typescript
async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new ApiError(data.error, res.status);
  }
  return res.json();
}
```

### Task F-4: Zustand Auth Store

**Files to create:**
- `frontend/src/store/authStore.ts`

**Store shape:**
```typescript
type AuthState = {
  user: { id: string; email: string } | null;
  setUser: (user: AuthState['user']) => void;
  clearUser: () => void;
};
```
The store does not hold tokens. Tokens live in HTTP-only cookies managed by the browser. The store holds only the user object for UI rendering.

### Task F-5: Login Form Component

**Files to create:**
- `frontend/src/components/auth/LoginForm.tsx`

**Requirements:**
- Uses `react-hook-form` + `zod` schema:
  - `email`: required, valid email format
  - `password`: required, min 8 characters
- On submit: calls `POST /auth/login` via `apiPost`
- On success: sets user in `authStore`, calls `router.push('/dashboard')`
- On 401: shows toast/error "Invalid email or password"
- On 400: shows field-level validation error
- On network error: shows "Network error, please try again"
- Shows loading spinner on submit button while request is pending
- Submit button disabled while form has validation errors or is submitting
- Uses shadcn/ui `Form`, `FormField`, `Input`, `Button`, `Card`
- Accessibility: `type="email"`, `type="password"`, keyboard submit, `aria-describedby` on error

**Zod schema:**
```typescript
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
```

### Task F-6: Dashboard Shell

**Files to create:**
- `frontend/src/components/dashboard/Header.tsx`
  - Displays user email from `authStore`
  - Logout button: calls `POST /auth/logout`, calls `authStore.clearUser()`, `router.push('/auth/login')`
- `frontend/src/components/common/Sidebar.tsx` — static nav links (Contracts, Settings) as placeholder items

### Task F-7: TanStack Query Setup

**Files to create:**
- `frontend/src/lib/queryClient.ts` — creates `QueryClient` with default options:
  - `staleTime: 1000 * 60 * 5` (5 minutes)
  - `retry: 1`
- `frontend/src/hooks/useAuth.ts` — custom hook wrapping `useQuery` for `GET /auth/me`, used to hydrate `authStore` on page load

### Task F-8: Frontend Component Tests

**Files to create:**
- `frontend/src/__tests__/LoginForm.test.tsx` — Vitest + React Testing Library:
  1. Component renders email input, password input, submit button
  2. Empty email shows validation error
  3. Invalid email format shows validation error
  4. Submit calls `POST /auth/login` with correct payload
  5. On 401 response, shows error message "Invalid email or password"
  6. On success, navigates to `/dashboard`

**Vitest config:**
- `frontend/vitest.config.ts` — jsdom environment, coverage provider v8, coverage threshold 80%

---

## Shared Infrastructure Tasks

### Task I-1: Monorepo Root Scaffolding

**Files to create at repo root:**
- `.gitignore` — node_modules, .env, .env.local, dist, .next, coverage, *.log, .DS_Store, prisma/migrations/*, *.pem
- `.prettierrc` — root config (both apps inherit it)
- `README.md` — quickstart: prerequisites, `docker compose up`, seed instructions, test commands

**No monorepo tooling (pnpm workspaces/Nx) for MVP** — two separate `package.json` files, installed independently.

### Task I-2: Docker Compose

**File to create:**
- `docker-compose.yml` at repo root

**Services:**
```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: contractiq
      POSTGRES_PASSWORD: contractiq
      POSTGRES_DB: contractiq_dev
    ports: ["5432:5432"]
    volumes: [postgres_data:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U contractiq"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports: ["3001:3001"]
    env_file: ./backend/.env
    depends_on:
      postgres: { condition: service_healthy }
      redis: { condition: service_healthy }
    command: sh -c "npx prisma migrate deploy && node dist/main.js"
    healthcheck:
      test: ["CMD-SHELL", "curl -f http://localhost:3001/api/health || exit 1"]
      interval: 15s
      timeout: 5s
      retries: 5

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports: ["3000:3000"]
    env_file: ./frontend/.env.local
    depends_on:
      backend: { condition: service_healthy }

volumes:
  postgres_data:
```

**Dockerfiles to create:**
- `backend/Dockerfile` — multi-stage: `node:20-alpine` builder runs `npm ci && npm run build`, production stage copies `dist/`, `node_modules`, `prisma/`
- `frontend/Dockerfile` — multi-stage: `node:20-alpine` builder runs `npm ci && npm run build`, production stage copies `.next/standalone`

### Task I-3: Environment Variables

**`backend/.env.example`:**
```env
# Database
DATABASE_URL=postgresql://contractiq:contractiq@localhost:5432/contractiq_dev

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_ACCESS_SECRET=change_me_access_secret
JWT_REFRESH_SECRET=change_me_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# App
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

**`frontend/.env.example`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Task I-4: GitHub Actions CI

**File to create:**
- `.github/workflows/ci.yml`

**Pipeline stages:**
```
trigger: push to any branch, PR to main

jobs:
  lint-backend:
    - checkout
    - node 20
    - npm ci (in backend/)
    - npm run lint

  lint-frontend:
    - checkout
    - node 20
    - npm ci (in frontend/)
    - npm run lint

  test-backend:
    services:
      postgres: postgres:16-alpine
      redis: redis:7-alpine
    steps:
      - checkout
      - node 20
      - npm ci (in backend/)
      - npx prisma migrate deploy
      - npm run test:cov
      - upload coverage report

  test-frontend:
    steps:
      - checkout
      - node 20
      - npm ci (in frontend/)
      - npm run test:coverage
      - upload coverage report

  build-docker:
    needs: [lint-backend, lint-frontend, test-backend, test-frontend]
    steps:
      - docker build backend/
      - docker build frontend/
```

**Coverage gate:** CI fails if coverage drops below 80% (enforced by Jest and Vitest config thresholds).

---

## Parallel Work Coordination

The following sequence must be respected:

```
[Day 1 — Sequential]
  Task I-1 (root scaffolding) → Task I-3 (.env files)
  Both devs agree on API contract (this document)

[Day 2-3 — Parallel]
  Backend dev: B-1 → B-2 → B-3 → B-4 → B-5 → B-6 → B-7 → B-8
  Frontend dev: F-1 → F-2 → F-3 → F-4 → F-5 → F-6 → F-7 → F-8

[Day 3-4 — Parallel]
  Task I-2 (Docker Compose) — either dev, unblocked once both Dockerfiles exist
  Task I-4 (GitHub Actions) — either dev, unblocked after tests pass locally

[Day 4 — Integration]
  docker compose up — verify all 4 services healthy
  Verify E2E: register → login → dashboard → logout
  Fix any integration issues
```

Frontend can use `msw` (Mock Service Worker) during development to mock the backend contract defined in this document, allowing true parallel work without waiting for backend completion.

---

## Definition of Done

- [ ] `docker compose up` starts all 4 services without errors
- [ ] `GET /api/health` returns 200
- [ ] `POST /api/auth/register` creates user and returns tokens
- [ ] `POST /api/auth/login` returns tokens; sets HTTP-only cookie
- [ ] `GET /api/auth/me` with valid cookie returns user profile
- [ ] Frontend loads on `localhost:3000` without console errors
- [ ] Login form submits, redirects to dashboard on success
- [ ] Logout clears cookie and redirects to login
- [ ] `/dashboard` without cookie redirects to `/auth/login`
- [ ] Backend unit tests pass with >= 80% coverage
- [ ] Frontend component tests pass with >= 80% coverage
- [ ] GitHub Actions CI pipeline passes on all steps
- [ ] Docker images build without errors in CI
- [ ] `npm run lint` exits 0 in both `frontend/` and `backend/`
- [ ] No secrets committed (only `.env.example` files in repo)

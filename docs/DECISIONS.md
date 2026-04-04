# ContractIQ — Architecture Decision Records (ADRs)

ADRs document significant technical choices made during development. Each record captures the context, the options considered, the decision made, and the consequences.

Format: **ADR-NNN — Title**
Status: Proposed | Accepted | Deprecated | Superseded by ADR-NNN

---

## ADR-001 — Next.js 14 with App Router (not Pages Router)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
The frontend framework needs to be selected for ContractIQ. The system requires server-side rendering for SEO on public pages, protected routes with middleware, and a component model compatible with React 18 features (Server Components, Suspense).

### Options Considered
1. Next.js 14 App Router
2. Next.js 14 Pages Router (legacy)
3. Remix
4. Vite + React SPA

### Decision
Next.js 14 with App Router.

### Rationale
- App Router supports React Server Components (RSC), enabling data fetching at the component level without client-side hydration overhead
- Edge middleware natively supports route protection without a client-side redirect flash
- The Pages Router is in maintenance mode; investing in App Router ensures alignment with the Next.js roadmap
- Remix and pure SPA were ruled out: Remix lacks the ecosystem maturity and shadcn/ui integration; SPA lacks SSR needed for future public-facing pages

### Consequences
- All layout and page files must use the App Router convention (`app/` directory)
- Client components require explicit `'use client'` directive
- `useRouter` from `next/navigation` (not `next/router`)
- Data fetching patterns differ from Pages Router (`fetch` in Server Components, TanStack Query in Client Components)

---

## ADR-002 — HTTP-only Cookies for Token Storage (not localStorage)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
JWT tokens must be stored on the client after authentication. The two primary options are `localStorage`/`sessionStorage` and HTTP-only cookies.

### Options Considered
1. `localStorage` with `Authorization: Bearer <token>` header
2. HTTP-only cookies (set by server, not accessible via JavaScript)
3. In-memory only (lost on page refresh)

### Decision
HTTP-only cookies for both `access_token` and `refresh_token`.

### Rationale
- `localStorage` is vulnerable to XSS: any injected script can read and exfiltrate tokens
- HTTP-only cookies cannot be read by JavaScript, eliminating XSS-based token theft
- `SameSite=Lax` provides CSRF protection for state-changing requests without explicit CSRF tokens
- `SameSite=Strict` was considered but would break OAuth redirects from third-party providers (Google SSO, planned for US-1.2)
- In-memory storage is unsuitable for production: tokens lost on refresh, tabs do not share state

### Consequences
- All API calls from the frontend must use `credentials: 'include'`
- CORS must be configured with `credentials: true` and explicit origin (not `*`)
- The `refresh_token` cookie path is scoped to `/api/auth/refresh` to minimize exposure
- Token values are not readable from frontend JavaScript — the Zustand `authStore` holds user metadata only (email, id), not the token string

---

## ADR-003 — Refresh Token Rotation with Redis Backing

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
Refresh tokens are long-lived (7 days) and must be revocable. If a refresh token is leaked, the attacker could silently maintain access indefinitely. A mechanism is needed to detect and mitigate refresh token reuse.

### Options Considered
1. Stateless refresh tokens (JWT only, no server state)
2. Stateful refresh tokens stored in PostgreSQL
3. Stateful refresh tokens stored in Redis with rotation

### Decision
Refresh token rotation with Redis-backed token hashes.

### Rationale
- Stateless refresh tokens cannot be revoked on logout — unacceptable for a security-sensitive B2B product
- PostgreSQL is persistent but slower for high-frequency token lookups and has no built-in TTL mechanism
- Redis provides O(1) key lookup, native TTL (matching the 7-day token expiry), and is already in the stack for caching
- Rotation (invalidating old token on each use) means a leaked token that has been used once is automatically invalidated

### Consequences
- Redis becomes a dependency for authentication — backend cannot authenticate users if Redis is unavailable
- Refresh token storage key: `refresh_token:<userId>:<sha256(tokenValue)>` with TTL 7 days
- On each `/auth/refresh` call: verify signature, look up hash in Redis, delete old hash, store new hash
- On `/auth/logout`: delete the hash from Redis; subsequent use of the old refresh token fails
- If a reuse is detected (hash not found but token is otherwise valid), treat as potential theft — invalidate all sessions for that user (future enhancement)

---

## ADR-004 — NestJS Modular Architecture

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
The backend must support a growing number of features (auth, organizations, contracts, AI analysis, notifications, billing) without becoming a monolith with tangled dependencies.

### Options Considered
1. NestJS with flat structure (all services in one folder)
2. NestJS with modular structure (each domain is a NestJS module)
3. Separate microservices (one per domain)
4. Express.js with manual organization

### Decision
NestJS with modular structure (`modules/<feature>/` per domain).

### Rationale
- NestJS modules enforce dependency inversion: each module declares what it exports and what it imports; circular dependencies become a compile-time error
- Modular structure scales to 20+ features without the complexity of microservices network overhead
- Microservices are premature for MVP: adds operational complexity (service discovery, inter-service auth) with no benefit at this scale
- Express.js lacks the built-in DI container, which would require manual wiring of dependencies

### Consequences
- Each feature must be self-contained: controller, service, DTOs, guards, strategies in its own folder
- Cross-module dependencies go through exported services and imported modules, never via direct instantiation
- Adding a new domain means creating a new module — no modification to existing modules required (Open/Closed principle)

---

## ADR-005 — Prisma as ORM (no raw SQL by default)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
The backend needs a database access layer. Options range from raw SQL drivers to full ORMs.

### Options Considered
1. Prisma ORM with generated client
2. TypeORM (popular in NestJS ecosystem)
3. Drizzle ORM
4. Raw `pg` driver with hand-written queries

### Decision
Prisma ORM.

### Rationale
- Prisma's schema-first approach (`schema.prisma`) acts as a single source of truth for the database schema, generating both the migration and the TypeScript client
- TypeORM has documented issues with complex relation loading and has fallen behind in active maintenance
- Drizzle is newer with a smaller ecosystem; migration tooling is less mature
- Raw `pg` requires manual typing of every query result and is error-prone for complex joins
- Prisma's generated types eliminate an entire class of runtime type errors

### Consequences
- The `prisma/schema.prisma` file is the authoritative schema definition — never modify the database directly
- Migrations are generated via `prisma migrate dev` and committed to version control
- Raw SQL is only permitted for performance-critical queries after tech lead review (documented in CONVENTIONS.md)
- The `passwordHash` field is excluded from all Prisma queries by using `select: { passwordHash: false }` in the service layer

---

## ADR-006 — Zustand for Frontend Global State (not Redux)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
The frontend needs global state management for at minimum: the authenticated user object and future notification state. The solution must be lightweight and compatible with React 18 and Next.js App Router.

### Options Considered
1. Redux Toolkit
2. Zustand
3. Jotai
4. React Context only

### Decision
Zustand.

### Rationale
- Redux Toolkit adds significant boilerplate (slices, actions, selectors) for state that is simple in this MVP
- Zustand is minimal: a store is a single function call, no provider needed at the root
- Jotai uses atomic model which adds cognitive overhead for team members unfamiliar with it
- React Context causes full subtree re-renders on any state change — unsuitable for frequently updating global state like auth
- Zustand works without a `Provider` wrapper, which avoids complications with Next.js App Router's Server Component model

### Consequences
- Zustand stores hold only derived UI state — no API calls inside stores
- Stores are typed via TypeScript interfaces (no `any`)
- Server Components cannot directly access Zustand state — they pass data as props or use cookies

---

## ADR-007 — TanStack Query for Client-Side Data Fetching

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
Client Components need to fetch data from the backend API, handle loading states, caching, and refetching. The solution must work with HTTP-only cookie authentication.

### Options Considered
1. TanStack Query (React Query v5)
2. SWR
3. `useEffect` + `fetch` manually
4. Apollo Client (GraphQL)

### Decision
TanStack Query.

### Rationale
- TanStack Query provides built-in caching, deduplication, background refetch, and mutation handling — all needed for contract management workflows
- SWR is simpler but lacks mutation invalidation patterns needed for CRUD operations in later US
- Manual `useEffect` + `fetch` is error-prone: missing loading state, missing error handling, missing cache invalidation
- Apollo requires a GraphQL API — the backend is REST; switching to GraphQL is a larger architectural decision for a future ADR
- `credentials: 'include'` works transparently with TanStack Query's fetch config

### Consequences
- All client-side API calls go through `useQuery` or `useMutation` — no direct `fetch` calls in components
- `QueryClient` is instantiated once in `lib/queryClient.ts` and provided via `QueryClientProvider` in the root layout
- Stale time set to 5 minutes by default; individual queries can override
- On mutation success, related queries are invalidated via `queryClient.invalidateQueries`

---

## ADR-008 — GitHub Actions for CI/CD (not CircleCI or Jenkins)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
Automated CI/CD is required to run lint, tests, and build on every push and PR.

### Options Considered
1. GitHub Actions
2. CircleCI
3. Jenkins
4. GitLab CI (would require platform migration)

### Decision
GitHub Actions.

### Rationale
- The repository is already on GitHub; GitHub Actions has zero additional setup for repository access
- GitHub Actions provides free minutes for public repositories and competitive pricing for private
- Docker service containers in Actions workflows are natively supported, allowing integration tests against real PostgreSQL and Redis
- CircleCI and Jenkins require separate accounts, secrets management, and webhook configuration
- The ecosystem of community Actions (e.g., `actions/setup-node`, `actions/cache`) covers all needed steps

### Consequences
- CI pipeline defined in `.github/workflows/ci.yml`
- Secrets stored in GitHub repository secrets (not in code): `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, database credentials for integration tests
- Merge to `main` is blocked unless all jobs pass
- Coverage reports uploaded as GitHub Actions artifacts for review

---

## ADR-009 — No Monorepo Tooling (pnpm workspaces / Nx / Turborepo) for MVP

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
With two separate packages (`frontend/` and `backend/`), a monorepo tool could provide shared dependency management, build caching, and task orchestration.

### Options Considered
1. pnpm workspaces with Turborepo
2. Nx
3. No tooling — independent `package.json` files

### Decision
No monorepo tooling for US-1. Two independent `package.json` files.

### Rationale
- Adding Turborepo or Nx in US-1 increases setup time and learning curve without immediate benefit
- The `shared/` package (types and constants) is small enough to be copied or referenced via relative path imports; a formal package link is not needed at this scale
- CI can run `cd backend && npm ci && npm test` and `cd frontend && npm ci && npm test` independently without build graph tooling
- Turborepo/Nx becomes valuable when build times grow or when the number of packages exceeds 5; neither condition applies to US-1

### Consequences
- Backend and frontend have separate `npm ci` and `npm test` commands in CI
- Types in `shared/` may need to be duplicated or imported via relative path until a monorepo tool is adopted
- This decision should be revisited after US-3 when the codebase is larger

---

## ADR-010 — Docker Compose for Local Development (not devcontainer or bare metal)

**Status:** Accepted
**Date:** 2026-04-04
**US:** US-1

### Context
The local development environment must be reproducible across all developer machines (macOS, Linux, Windows) and must include PostgreSQL and Redis.

### Options Considered
1. Docker Compose with all services
2. VS Code devcontainer
3. Bare metal (install PostgreSQL and Redis locally)
4. Podman Compose

### Decision
Docker Compose with all 4 services (PostgreSQL, Redis, backend, frontend).

### Rationale
- Docker Compose is the de facto standard for multi-service local environments; the entire team can run `docker compose up` without individual setup
- VS Code devcontainer is IDE-specific and not suitable for developers using JetBrains or terminal workflows
- Bare metal installation varies per OS and creates "works on my machine" problems
- Podman Compose is fully compatible but adds an unnecessary dependency choice when Docker is already required

### Consequences
- All developers must have Docker Desktop (or Docker Engine + Compose plugin) installed
- Code hot-reload in development mode requires volume mounts: `./backend/src:/app/src` and `./frontend/src:/app/src`
- Database migrations run automatically via `command: sh -c "prisma migrate deploy && node dist/main.js"` in the backend container
- Health checks ensure services start in correct dependency order (PostgreSQL healthy before backend, backend healthy before frontend)

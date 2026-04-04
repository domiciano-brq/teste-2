# ContractIQ — Architecture Overview

## High-Level System Design

ContractIQ is a multi-tenant B2B SaaS platform for intelligent contract management. The system is divided into three main layers: frontend, backend, and infrastructure.

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js 14)                    │
│    TypeScript, Tailwind CSS, shadcn/ui, TanStack Query      │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS / REST API / WebSockets
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                  Backend (NestJS)                            │
│  TypeScript, Prisma ORM, PostgreSQL, Redis, BullMQ          │
│  Authentication, Organizations, Contracts, AI Analysis      │
└──────────────────────┬──────────────────────────────────────┘
                       │
       ┌───────────────┼───────────────┐
       ▼               ▼               ▼
   PostgreSQL       Redis          OpenAI API
   (Contracts,   (Cache,          (GPT-4o
    Users)       Sessions)         Analysis)
```

## Technology Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + CSS modules
- **UI Components**: shadcn/ui
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form + Zod validation
- **Testing**: Vitest + React Testing Library
- **Linting**: ESLint + Prettier

### Backend
- **Framework**: NestJS
- **Language**: TypeScript (strict mode)
- **ORM**: Prisma
- **Database**: PostgreSQL
- **Caching**: Redis
- **Job Queue**: BullMQ (async tasks)
- **Real-time**: WebSockets (native NestJS)
- **AI Integration**: OpenAI GPT-4o + LangChain
- **Testing**: Jest
- **Linting**: ESLint + Prettier

### Infrastructure
- **Containerization**: Docker + Docker Compose (local)
- **Cloud**: AWS (S3, RDS, ElastiCache, Lambda for async tasks)
- **IaC**: Terraform
- **CI/CD**: GitHub Actions
- **Version Control**: Git / GitHub

### External Services
- **Authentication**: JWT + email/password, Google OAuth 2.0
- **AI Analysis**: OpenAI API (GPT-4o)
- **Digital Signature**: Third-party ICP-Brasil compliant service
- **Payments**: Stripe API
- **Email**: AWS SES or similar
- **Vector Database**: pgvector (PostgreSQL extension)

---

## Folder Structure

```
contractiq/
├── frontend/                          # Next.js 14 Application
│   ├── src/
│   │   ├── app/                       # App Router pages and layouts
│   │   │   ├── layout.tsx             # Root layout
│   │   │   ├── page.tsx               # Home/landing
│   │   │   ├── auth/
│   │   │   │   ├── login/page.tsx
│   │   │   │   ├── register/page.tsx
│   │   │   │   └── layout.tsx
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx
│   │   │       ├── page.tsx           # Dashboard home
│   │   │       ├── contracts/
│   │   │       ├── settings/
│   │   │       └── organization/
│   │   ├── components/
│   │   │   ├── common/                # Reusable components
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── ...
│   │   │   ├── auth/
│   │   │   ├── contracts/
│   │   │   └── dashboard/
│   │   ├── hooks/                     # Custom hooks
│   │   │   ├── useAuth.ts
│   │   │   ├── useContracts.ts
│   │   │   └── ...
│   │   ├── lib/                       # Utilities
│   │   │   ├── api.ts                 # API client setup
│   │   │   ├── validators.ts
│   │   │   └── ...
│   │   ├── store/                     # Zustand stores
│   │   │   ├── authStore.ts
│   │   │   ├── contractStore.ts
│   │   │   └── ...
│   │   ├── types/                     # TypeScript types
│   │   │   └── index.ts
│   │   └── middleware.ts              # Next.js middleware
│   ├── public/                        # Static assets
│   ├── .env.example
│   ├── .env.local
│   ├── next.config.js
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── package.json
│   └── __tests__/                     # Tests
│
├── backend/                           # NestJS Application
│   ├── src/
│   │   ├── main.ts                    # Entry point
│   │   ├── app.module.ts              # Root module
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   ├── filters/               # Exception filters
│   │   │   ├── guards/                # Auth guards, role guards
│   │   │   ├── interceptors/          # Response, logging
│   │   │   ├── middleware/            # Rate limiting, etc
│   │   │   ├── pipes/                 # Validation pipes
│   │   │   └── exceptions/            # Custom exceptions
│   │   ├── config/                    # Configuration service
│   │   ├── database/
│   │   │   ├── prisma.service.ts
│   │   │   └── migrations/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── dto/
│   │   │   │   ├── strategies/        # JWT, Google strategies
│   │   │   │   └── guards/
│   │   │   ├── users/
│   │   │   ├── organizations/
│   │   │   ├── contracts/
│   │   │   ├── ai/                    # AI analysis module
│   │   │   ├── notifications/
│   │   │   └── health/                # Health check
│   │   └── queue/                     # BullMQ job queues
│   ├── test/                          # Tests
│   ├── .env.example
│   ├── .env
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── nest-cli.json
│   ├── tsconfig.json
│   ├── package.json
│   └── docker-compose.override.yml    # For local development
│
├── shared/                            # Shared types and constants
│   ├── types/
│   │   ├── auth.ts
│   │   ├── contract.ts
│   │   └── ...
│   ├── constants/
│   │   └── index.ts
│   └── package.json
│
├── infra/                             # Infrastructure as Code
│   ├── terraform/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   ├── modules/
│   │   │   ├── rds/
│   │   │   ├── elasticache/
│   │   │   ├── ecs/
│   │   │   └── s3/
│   │   └── environments/
│   │       ├── dev.tfvars
│   │       ├── staging.tfvars
│   │       └── prod.tfvars
│   └── docker/
│       ├── Dockerfile.backend
│       ├── Dockerfile.frontend
│       └── docker-compose.yml
│
├── docs/                              # Documentation
│   ├── ARCHITECTURE.md                # This file
│   ├── SETUP.md                       # Local development setup
│   ├── API.md                         # API documentation
│   ├── CONVENTIONS.md                 # Code conventions
│   ├── DATABASE.md                    # Database schema
│   ├── DECISIONS.md                   # ADRs (Architecture Decision Records)
│   └── DEPLOYMENT.md                  # Production deployment guide
│
├── .github/
│   └── workflows/
│       ├── ci.yml                     # CI/CD pipeline
│       └── deploy.yml                 # Deployment workflow
│
├── docker-compose.yml                 # Local development environment
├── .gitignore
├── .prettierrc
├── .eslintrc.json
├── CLAUDE.md                          # Project conventions (for Claude)
└── README.md                          # Quick start guide
```

---

## Key Architectural Decisions

### 1. Multi-Tenant Architecture
- **Isolation**: Data is isolated by `organizationId` at the database level
- **Row-Level Security**: PostgreSQL policies enforce tenant isolation
- **Frontend**: User context includes current organization; cannot access other tenants

### 2. Authentication & Authorization
- **JWT-based**: Stateless authentication with access + refresh tokens
- **HTTP-only Cookies**: Tokens stored securely in HTTP-only cookies (XSS protection)
- **Role-Based Access Control (RBAC)**: Roles (owner, admin, member) control feature access
- **Refresh Token Rotation**: Refresh tokens rotated on each use; revoked on logout

### 3. API Design
- **RESTful**: Standard REST conventions for CRUD operations
- **Pagination**: All list endpoints support cursor-based pagination
- **Error Handling**: Consistent error response format with error codes
- **Versioning**: Future-proof via `Accept: application/vnd.contractiq.v1+json` header (optional)

### 4. State Management
- **Frontend**: Zustand for global state (auth, notifications)
- **Backend**: NestJS services + Prisma repositories
- **Cache**: Redis for session cache, frequently accessed data

### 5. Async Processing
- **BullMQ Queues**: Long-running tasks (AI analysis, PDF processing, emails)
- **Job Retries**: Automatic retry with exponential backoff
- **Monitoring**: Dashboard for job status and failures

### 6. Security
- **HTTPS**: Enforced in production
- **CORS**: Allowlist specific origins
- **Rate Limiting**: Per-IP + per-user rate limits on sensitive endpoints
- **CSRF Protection**: Tokens for state-changing operations
- **Input Validation**: Zod (frontend) + class-validator (backend)
- **Password Security**: Bcrypt hashing with cost factor 10+

### 7. Testing Strategy
- **Pyramid**: Unit (70%) > Integration (20%) > E2E (10%)
- **Backend**: Jest for unit + integration tests
- **Frontend**: Vitest + React Testing Library for components
- **E2E**: Critical user flows (login, contract creation, signature)

### 8. Deployment
- **Containerization**: Docker for consistency across environments
- **Infrastructure as Code**: Terraform for AWS resources
- **CI/CD**: GitHub Actions for automated testing and deployment
- **Environments**: dev, staging, production with separate .tfvars

---

## Scaling Considerations

### Horizontal Scaling
- **Backend**: Stateless NestJS instances behind load balancer
- **Frontend**: Static Next.js builds served by CDN (Cloudflare, CloudFront)
- **Database**: Primary-replica PostgreSQL setup; read replicas for reporting

### Vertical Scaling
- **Cache**: Redis cluster for distributed caching
- **Jobs**: Multiple BullMQ workers for parallel processing
- **Storage**: S3 with lifecycle policies for old contracts

### Monitoring
- **Logs**: CloudWatch or ELK stack
- **Metrics**: Prometheus + Grafana
- **APM**: DataDog or New Relic for application performance
- **Alerts**: PagerDuty for incidents

---

## Related Documentation

- **[SETUP.md](./SETUP.md)** — How to run locally
- **[API.md](./API.md)** — API endpoints and schemas
- **[CONVENTIONS.md](./CONVENTIONS.md)** — Code style, naming, Git workflow
- **[DATABASE.md](./DATABASE.md)** — Schema, migrations, relationships
- **[DECISIONS.md](./DECISIONS.md)** — Architecture Decision Records (ADRs)

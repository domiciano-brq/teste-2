# CLAUDE.md

## Stack e Tecnologias

### Frontend
- **Next.js 14** — React framework com App Router
- **TypeScript** — Type-safe JavaScript
- **Tailwind CSS** — Utility-first CSS
- **shadcn/ui** — Component library
- **TanStack Query** — Data fetching & caching
- **Zustand** — State management
- **React Hook Form + Zod** — Form validation
- **Vitest** — Unit testing
- **Prettier + ESLint** — Code formatting & linting

### Backend
- **NestJS** — Node.js framework
- **TypeScript** — Type-safe JavaScript
- **Prisma ORM** — Database layer
- **PostgreSQL** — Primary database
- **Redis** — Cache & sessions
- **BullMQ** — Job queues
- **OpenAI GPT-4o** — AI analysis
- **Jest** — Unit testing
- **Prettier + ESLint** — Code formatting & linting

### Infrastructure
- **Docker & Docker Compose** — Containerization (local dev)
- **PostgreSQL 15+** — Database server
- **Redis 7+** — Cache/queue server
- **AWS** — Cloud infrastructure (production)
- **Terraform** — Infrastructure as Code
- **GitHub Actions** — CI/CD

## Estrutura de Pastas

```
contractiq/
├── frontend/                    # Next.js 14 application
│   ├── src/
│   │   ├── app/               # Page components (App Router)
│   │   ├── components/        # Reusable components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utilities, API client
│   │   ├── store/             # Zustand state stores
│   │   └── types/             # TypeScript types
│   └── package.json
├── backend/                     # NestJS application
│   ├── src/
│   │   ├── modules/           # Feature modules
│   │   ├── common/            # Shared utilities
│   │   ├── database/          # Prisma service
│   │   └── main.ts            # Entry point
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── migrations/        # Database migrations
│   └── package.json
├── shared/                      # Shared types & constants
├── infra/                       # Terraform & Docker config
├── docs/                        # Comprehensive documentation
│   ├── ARCHITECTURE.md         # System design
│   ├── SETUP.md               # Local development guide
│   ├── CONVENTIONS.md         # Code style & patterns
│   ├── DATABASE.md            # Schema & migrations
│   ├── API.md                 # API specification
│   ├── DECISIONS.md           # Architecture Decision Records
│   └── DEPLOYMENT.md          # Deployment guide
├── .github/
│   └── workflows/             # GitHub Actions CI/CD
├── docker-compose.yml         # Local development setup
├── .gitignore
├── CLAUDE.md                  # Este arquivo
└── README.md                  # Quick start guide
```

## Comandos

### Setup Inicial
```bash
# Clone repository
git clone https://github.com/domiciano-brq/teste-2.git
cd teste-2

# Backend setup
cd backend && npm install && cd ..

# Frontend setup
cd frontend && npm install && cd ..
```

### Desenvolvimento Local
```bash
# Iniciar todos os serviços (Docker)
docker compose up -d

# Backend (standalone)
cd backend && npm run dev

# Frontend (standalone)
cd frontend && npm run dev

# Testes
cd backend && npm test      # Backend tests
cd frontend && npm test     # Frontend tests
```

### Build e Produção
```bash
# Backend build
cd backend && npm run build

# Frontend build
cd frontend && npm run build

# Docker build
docker compose build
```

## Convencoes

### Padrões de Código
- **Naming**: camelCase (variables), PascalCase (classes/components), UPPER_SNAKE_CASE (constants)
- **Imports**: Organize por: 1) externos, 2) relativos (distância)
- **TypeScript**: Sempre usar strict mode, evitar `any`
- **React**: Apenas functional components com hooks
- **Forms**: React Hook Form + Zod para validação
- **API calls**: TanStack Query para async state
- **State**: Zustand para global state, Query para server state

### Git Workflow
- **Branches**: `feature/*, bugfix/*, hotfix/*, refactor/*, docs/*`
- **Commits**: Formato: `type(scope): description` (ex: `feat(auth): add JWT refresh`)
- **PRs**: Title em formato de commit, description com context e testing notes
- **Branch Protection**: main requer approval antes de merge

### Documentacao
- Manter `/docs/` atualizado com mudancas arquiteturais
- Adicionar JSDoc em funções exportadas
- Documentar DTOs e schemas API
- Manter README atualizado

## Boas Praticas

### Frontend
- Use Next.js Image component para otimizar imagens
- Prefira shadcn/ui components vs custom UI
- Cache API responses com TanStack Query
- Use React.memo/useMemo para evitar re-renders
- Tested components com React Testing Library

### Backend
- Use Prisma select() para buscar apenas campos necessarios
- Evitar N+1 queries com include() planejado
- Implementar rate limiting em endpoints sensiveis
- Adicionar JSDoc em services/controllers
- Testar integration tests com banco de dados

### Database
- Criar migrations com Prisma para cada schema change
- Indexes para fields usados em WHERE/ORDER BY
- Foreign keys com cascade delete quando apropriado
- Seed data para local development

### DevOps
- Docker Compose para local development reproduzivel
- Terraform para infrastructure as code
- GitHub Actions para CI/CD
- Logs estruturados (Winston ou similar)
- Health checks em /health endpoint

## Regras Tecnicas

1. **TypeScript Strict Mode**: Obrigatorio em frontend e backend
2. **Testing**: Minimo 80% coverage (unit + integration)
3. **Linting**: Sem erros ESLint/Prettier antes de commit
4. **Git**: Pre-commit hooks (husky) executam lint + format
5. **Security**: Senhas hasheadas, JWT tokens validados, CORS configurado
6. **Conventions**: Seguir padroes definidos em `/docs/CONVENTIONS.md`
7. **Migrations**: Database changes via Prisma migrations
8. **Environment**: Variaveis de ambiente em .env (nunca commitadas)

## Documentacao Detalhada

Consulte os arquivos em `/docs/`:
- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Visao geral do sistema, decisoes tecnicas
- **[SETUP.md](./docs/SETUP.md)** — Como rodar localmente, troubleshooting
- **[CONVENTIONS.md](./docs/CONVENTIONS.md)** — Padroes de codigo, git workflow
- **[DATABASE.md](./docs/DATABASE.md)** — Schema, migrations, relacionamentos
- **[API.md](./docs/API.md)** — Endpoints, autenticacao, exemplos
- **[DECISIONS.md](./docs/DECISIONS.md)** — Architecture Decision Records
- **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** — Staging, producao, CI/CD

## Squad Workflow

This workspace is being operated by a squad of AI agents.

Pipeline:
1. Product Owner
2. Tech Lead
3. Dev Backend + Dev Frontend (parallel)
4. QA
5. PR

Flow: Product Owner → Tech Lead → [Dev Backend | Dev Frontend] → QA → PR

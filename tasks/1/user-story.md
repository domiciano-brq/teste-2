# US-1 — ContractIQ: MVP — Foundational Setup & Architecture

## Contexto

ContractIQ é uma plataforma SaaS para gestão inteligente de contratos. Este epic cobre a configuração inicial do projeto, estrutura de repositório, setup de infraestrutura, configurações de segurança e padrões de desenvolvimento que fundamentam todas as features subsequentes.

## História

Como _arquiteto/tech lead_,
quero estabelecer a fundação técnica do projeto (repo, Docker, CI/CD, auth base),
para que a squad possa construir features com velocidade, confiança e padrões consistentes.

## Critérios de Aceitação

### Repositório e Estrutura
1. Repositório GitHub inicializado com branch protection (main) e políticas de PR
2. Estrutura de pastas estabelecida:
   - `/frontend` — Next.js + TypeScript
   - `/backend` — NestJS + TypeScript
   - `/shared` — tipos compartilhados, constantes
   - `/infra` — Terraform, Docker Compose
   - `/docs` — Arquitetura, decisões, API
3. Ambos `backend` e `frontend` com `package.json`, tsconfig, eslint, prettier configurados
4. `.gitignore` configurado para Node, .env, logs, etc.

### Docker e Ambiente Local
1. `docker-compose.yml` orquestra: PostgreSQL, Redis, backend, frontend
2. `.env.example` documenta variáveis obrigatórias
3. Startup local em `docker compose up` sem erros
4. Health checks configurados para cada serviço

### Backend (NestJS)
1. Projeto NestJS inicializado com estrutura modular (auth, users, orgs, contracts, etc.)
2. Prisma ORM integrado com migrations
3. PostgreSQL conectado via Prisma
4. Redis configurado para cache/sessões
5. Variáveis de ambiente via `.env` (12-factor)
6. Logging estruturado (Winston ou similar)
7. Error handling middleware global
8. Rate limiting básico implementado

### Frontend (Next.js)
1. Projeto Next.js 14 com App Router
2. TypeScript, Tailwind CSS, shadcn/ui setup
3. TanStack Query configurado para API calls
4. Zustand para state management
5. React Hook Form + Zod para validação de forms
6. Environment variables setup (.env.local, .env.example)
7. Basic layout e página inicial (landing ou dashboard shell)

### Autenticação Base
1. Backend: Endpoints básicos POST /auth/register, POST /auth/login retornando JWT
2. Frontend: Login form conectado ao backend
3. JWT tokens armazenados em HTTP-only cookies (seguro contra XSS)
4. Middleware de autenticação no backend validando tokens
5. Protected routes no frontend (redirecionamento se não autenticado)

### CI/CD Inicial
1. GitHub Actions workflow para lint + tests + build (main + PRs)
2. Testes unitários executando em CI
3. Testes de integração (banco de dados) rodando em CI
4. Build do Docker images (backend + frontend)
5. Relatório de coverage (target >= 80%)

### Banco de Dados
1. Schema inicial com tabelas: users, organizations, memberships, contracts
2. Migrations versionadas (Prisma)
3. Seed script para dados de teste

### Segurança Base
1. CORS configurado (allowlist de origens)
2. CSRF tokens se aplicável
3. Senhas hasheadas (bcrypt)
4. Secrets não commitados (.env.example como guia)
5. Rate limiting em endpoints sensíveis

### Documentação
1. `/docs/ARCHITECTURE.md` — visão geral da arquitetura, stack
2. `/docs/API.md` — endpoints iniciais documentados (OpenAPI/Swagger)
3. `/docs/SETUP.md` — Como rodar localmente, troubleshooting
4. `/docs/CONVENTIONS.md` — Padrões de código, nomes, estrutura
5. `/docs/DATABASE.md` — Schema, migrations, relacionamentos

## Regras Técnicas

- Seguir conventions do CLAUDE.md
- Next.js 14 obrigatoriamente (App Router, não Pages Router)
- TypeScript strict mode em ambos frontend e backend
- Prisma para ORM (sem raw queries sem review)
- Sem magic strings — usar constantes definidas
- Testes: jest (backend), vitest (frontend) — mínimo 80% coverage
- Prettier + ESLint com pre-commit hooks
- Docker Compose para ambiente local reproduzível

## Critérios de Teste (QA)

### API
- GET /health retorna 200 (backend liveness)
- POST /auth/register com email/senha válido cria user e retorna tokens
- POST /auth/register com email duplicado retorna 409
- POST /auth/login com credenciais corretas retorna tokens
- POST /auth/login com credenciais incorretas retorna 401
- Endpoint protegido sem token retorna 401
- Endpoint protegido com token inválido retorna 401
- Endpoint protegido com token válido acessa recurso

### E2E
- Frontend carrega sem erros (Next.js app disponível em localhost:3000)
- Login page renderiza corretamente
- Pode fazer login com credenciais válidas, redirect para dashboard
- Logout limpa tokens, redirect para login
- Protegidas routes sem autenticação redirecionam para login
- Docker Compose startup sem erros, todos serviços healthy

## Fora do Escopo

- Autenticação com Google SSO (US-1.2)
- Criação de organizações e convites (US-2.x)
- Editor de contratos ou upload (US-3.x)
- Análise de IA (US-4.x)
- Assinatura digital (US-5.x)
- Dashboard com dados reais (US-6.x)
- Billing e Stripe (US-7.x)
- Testes E2E cross-browser (será em phase posterior)
- Deployment em produção (será após consolidação em staging)

## Tarefas Técnicas Preliminares

1. Criar repositório público no GitHub
2. Configurar branch protection em `main`
3. Setup inicial de Next.js 14 com TypeScript
4. Setup inicial de NestJS com TypeScript
5. Criar docker-compose.yml com PostgreSQL, Redis
6. Configurar GitHub Actions workflow básico
7. Criar `.env.example` com variáveis mínimas
8. Escrever `/docs/SETUP.md` com instruções locais
9. Escrever `/docs/ARCHITECTURE.md` com visão geral
10. Escrever `/docs/CONVENTIONS.md` com padrões

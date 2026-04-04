# ContractIQ — Intelligent Contract Management Platform

ContractIQ is a B2B SaaS platform for intelligent contract management with AI-powered analysis, digital signatures, and collaboration features.

## Features (MVP)

- Email/password authentication + Google SSO (phase 2)
- Multi-tenant organization management
- WYSIWYG contract editor with templates
- PDF/DOCX upload and OCR
- AI risk analysis (abusive clauses, attention points)
- Integrated digital signature (ICP-Brasil)
- Dashboard with contract lifecycle tracking
- Email alerts and in-app notifications
- Complete audit trail
- Stripe billing integration

## Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **TypeScript**, **Tailwind CSS**, **shadcn/ui**
- **TanStack Query**, **Zustand**, **React Hook Form**

### Backend
- **NestJS** with **Prisma ORM**
- **PostgreSQL**, **Redis**, **BullMQ**
- **OpenAI GPT-4o**, **LangChain**

### Infrastructure
- **Docker** + **Docker Compose** (local dev)
- **AWS** (production)
- **Terraform** (IaC)
- **GitHub Actions** (CI/CD)

## Quick Start

### Prerequisites
- **Node.js** v18.18+ or v20+ (LTS)
- **Docker** v24.0+
- **Git**

### 1. Clone & Setup
```bash
git clone https://github.com/domiciano-brq/teste-2.git
cd teste-2

# Install dependencies
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### 2. Configure Environment
```bash
# Create backend .env
cp backend/.env.example backend/.env

# Create frontend .env
cp frontend/.env.example frontend/.env.local
```

### 3. Start Services
```bash
# All-in-one with Docker Compose
docker compose up -d

# Verify health
curl http://localhost:3001/health
```

### 4. Access Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Swagger Docs**: http://localhost:3001/api/docs
- **Prisma Studio**: `cd backend && npx prisma studio`

## Development

### Backend Development
```bash
cd backend
npm run dev           # Start dev server
npm test              # Run tests
npm run lint          # Check code style
npm run format        # Auto-format code
npx prisma migrate dev  # Create database migration
```

### Frontend Development
```bash
cd frontend
npm run dev           # Start dev server
npm test              # Run tests
npm run lint          # Check code style
npm run format        # Auto-format code
```

### Database
```bash
cd backend

# Apply migrations
npx prisma migrate dev

# Open Prisma Studio (visual DB explorer)
npx prisma studio

# Reset database (dev only!)
npx prisma migrate reset

# Seed test data
npx prisma db seed
```

## Project Structure

```
contractiq/
├── frontend/              # Next.js application
├── backend/               # NestJS application
├── shared/                # Shared types & constants
├── infra/                 # Terraform & Docker config
├── docs/                  # Comprehensive documentation
│   ├── ARCHITECTURE.md    # System design
│   ├── SETUP.md          # Detailed setup guide
│   ├── CONVENTIONS.md    # Code style & patterns
│   ├── DATABASE.md       # Schema & migrations
│   ├── API.md            # API specification
│   ├── DECISIONS.md      # Architecture Decision Records
│   └── DEPLOYMENT.md     # Production deployment
├── docker-compose.yml     # Local development setup
└── CLAUDE.md             # Instructions for AI agents
```

## Documentation

Complete documentation available in `/docs/`:

- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — System design, tech stack justification, scaling strategy
- **[SETUP.md](./docs/SETUP.md)** — Local development setup, troubleshooting, debugging
- **[CONVENTIONS.md](./docs/CONVENTIONS.md)** — Code style, naming, git workflow, testing
- **[DATABASE.md](./docs/DATABASE.md)** — Schema, migrations, relationships, optimization
- **[API.md](./docs/API.md)** — REST API endpoints, authentication, examples
- **[DECISIONS.md](./docs/DECISIONS.md)** — Architecture Decision Records (ADRs)
- **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** — Staging, production deployment, CI/CD

## Testing

### Run All Tests
```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm test

# With coverage
npm test -- --coverage
```

### Test Strategy
- **Unit Tests** (70%) — Pure functions, isolated logic
- **Integration Tests** (20%) — Database, API contracts
- **E2E Tests** (10%) — Critical user flows
- **Target Coverage**: >= 80%

### GitHub Actions CI/CD
All tests run automatically on:
- Push to any branch
- Pull request to `main`
- Tag push (release)

View status: https://github.com/domiciano-brq/teste-2/actions

## Deployment

### Local Development
```bash
docker compose up -d
```

### Staging (Automatic)
Automatic deployment on PR merge to `main`:
```
https://staging.contractiq.dev
```

### Production (Manual)
```bash
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin v1.0.0
./scripts/deploy-prod.sh v1.0.0
```

See [DEPLOYMENT.md](./docs/DEPLOYMENT.md) for details.

## API Examples

### Register
```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### Login
```bash
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### Health Check
```bash
curl http://localhost:3001/health
```

Full API documentation: [API.md](./docs/API.md)

## Team Workflow

### Squad Structure
- **Product Owner** — Define features, write user stories
- **Tech Lead** — Architecture, design reviews
- **Dev Backend** — NestJS development
- **Dev Frontend** — Next.js development
- **QA** — Testing, quality assurance

### Git Workflow

**Branch naming:**
```
feature/user-authentication
bugfix/login-validation
hotfix/critical-security
refactor/auth-service
docs/api-documentation
```

**Commit format:**
```
type(scope): short description

Longer explanation if needed.

Closes #123
```

**PR process:**
1. Create feature branch from `main`
2. Push commits with proper format
3. Create PR with description
4. All tests must pass
5. Require code review approval
6. Merge and delete branch

### Pull Request Template
```markdown
## Summary
Brief description of changes

## Changes
- What was changed
- Another change
- Third change

## Testing
- [x] Unit tests added
- [x] Integration tests passing
- [x] Manual testing completed

## Related Issues
Closes #123
```

## Troubleshooting

### Port Already in Use
```bash
# Find process
lsof -i :3000

# Kill process
kill -9 <PID>
```

### Database Connection Failed
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Reset database
docker compose down -v
docker compose up -d
```

### Tests Failing
```bash
# Clear cache
rm -rf node_modules/.cache

# Reinstall
npm ci

# Run tests in watch mode
npm test -- --watch
```

See [SETUP.md](./docs/SETUP.md) for more troubleshooting.

## Contributing

1. **Read documentation**: Check [CONVENTIONS.md](./docs/CONVENTIONS.md)
2. **Create feature branch**: `git checkout -b feature/your-feature`
3. **Follow code style**: ESLint + Prettier enforce rules
4. **Write tests**: Maintain 80%+ coverage
5. **Create PR**: With description and related issues
6. **Code review**: Wait for approval, address feedback
7. **Merge**: Squash commits if multiple, keep history clean

## Code of Conduct

- Respectful communication in PRs and issues
- Timely code reviews (target: 24 hours)
- Ask questions in comments, don't assume
- Share knowledge and help teammates

## License

[Add your license here]

## Contact

- **Issues**: GitHub Issues
- **Slack**: #contractiq channel
- **Email**: team@contractiq.dev

## Resources

### External Documentation
- [Next.js 14 Docs](https://nextjs.org/docs)
- [NestJS Docs](https://docs.nestjs.com/)
- [Prisma Docs](https://www.prisma.io/docs/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [TypeScript Docs](https://www.typescriptlang.org/docs/)
- [Docker Docs](https://docs.docker.com/)
- [Terraform Docs](https://www.terraform.io/docs/)

### Internal Links
- Internal API Docs: http://localhost:3001/api/docs
- Architecture: [ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- Decisions: [DECISIONS.md](./docs/DECISIONS.md)
- Conventions: [CONVENTIONS.md](./docs/CONVENTIONS.md)

## Support

**Questions?**
1. Check relevant doc in `/docs/`
2. Search existing GitHub issues
3. Ask in team Slack channel
4. Create new GitHub issue if needed

---

**Last Updated**: 2024-04-04
**Version**: 1.0.0-alpha
**Maintainers**: ContractIQ Team

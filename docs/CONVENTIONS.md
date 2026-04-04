# ContractIQ — Code Conventions

## 1. Language and TypeScript

### Strict Mode
Both `frontend/tsconfig.json` and `backend/tsconfig.json` must have:
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

### No `any`
The `any` type is forbidden. Use `unknown` and narrow the type, or define proper interfaces.

Exception: when interfacing with third-party libraries that have poor typings, use a comment:
```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const result = externalLib.method() as SomeKnownType;
```

### No Magic Strings
Define string constants in `shared/constants/index.ts`:
```typescript
export const API_ROUTES = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
  },
  HEALTH: '/health',
} as const;
```

Use enums for bounded sets of values:
```typescript
export enum Role {
  OWNER = 'OWNER',
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}
```

---

## 2. File and Folder Naming

### General Rules
- **Folders**: `kebab-case` (e.g., `auth`, `common`, `react-query`)
- **TypeScript files**: `kebab-case` for non-component files (e.g., `auth.service.ts`, `api.ts`, `queryClient.ts`)
- **React components**: `PascalCase` (e.g., `LoginForm.tsx`, `Header.tsx`)
- **Test files**: same name as the file under test with `.spec.ts` (backend) or `.test.tsx` (frontend) suffix

### Backend File Naming
```
auth.module.ts
auth.controller.ts
auth.controller.spec.ts
auth.service.ts
auth.service.spec.ts
register.dto.ts
login.dto.ts
jwt.strategy.ts
jwt-auth.guard.ts
current-user.decorator.ts
global-exception.filter.ts
logging.interceptor.ts
prisma.service.ts
configuration.ts
```

### Frontend File Naming
```
LoginForm.tsx
LoginForm.test.tsx
Header.tsx
Sidebar.tsx
authStore.ts
useAuth.ts
api.ts
queryClient.ts
middleware.ts
```

---

## 3. TypeScript Naming Conventions

### Variables and Functions
- `camelCase` for variables, functions, methods, and class properties
- Boolean variables prefixed with `is`, `has`, `can`, `should`:
  ```typescript
  const isAuthenticated = true;
  const hasPermission = false;
  ```
- Async functions use `async/await` — avoid `.then().catch()` chains

### Classes and Interfaces
- `PascalCase` for classes, interfaces, types, enums, and decorators
- Interfaces do NOT use `I` prefix (no `IAuthService`) — use descriptive names
- Type aliases end with `Type` only when the name would otherwise collide with a value:
  ```typescript
  type AuthState = { user: User | null };   // good
  interface TokenResponse { access_token: string; refresh_token: string; }
  ```

### Constants
- `SCREAMING_SNAKE_CASE` for module-level constants:
  ```typescript
  const MAX_LOGIN_ATTEMPTS = 5;
  const JWT_ACCESS_EXPIRY = '15m';
  ```

### Enums
- `PascalCase` for enum name, `SCREAMING_SNAKE_CASE` for values:
  ```typescript
  enum Role {
    OWNER = 'OWNER',
    ADMIN = 'ADMIN',
    MEMBER = 'MEMBER',
  }
  ```

---

## 4. Backend Conventions (NestJS)

### Module Structure
Every feature is a NestJS module. Each module contains:
```
modules/<feature>/
  <feature>.module.ts      # imports, providers, exports
  <feature>.controller.ts  # HTTP handlers only, no business logic
  <feature>.service.ts     # business logic, database calls
  <feature>.controller.spec.ts
  <feature>.service.spec.ts
  dto/
    <action>.dto.ts        # input validation with class-validator
```

### Controllers
- Handle HTTP only: extract params/body, call service, return result
- Do not contain `if/else` business logic
- Use `@ApiOperation` and `@ApiResponse` decorators for Swagger

```typescript
@Post('login')
@Throttle({ default: { limit: 5, ttl: 60000 } })
async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
  return this.authService.login(dto, res);
}
```

### Services
- All business logic lives in services
- Services call Prisma (or other services) — never call Prisma from controllers
- Throw NestJS `HttpException` subclasses (not plain `Error`):
  ```typescript
  throw new ConflictException('Email already registered');
  throw new UnauthorizedException('Invalid email or password');
  ```

### DTOs
- Every endpoint with a body has a DTO class
- Use `class-validator` decorators exclusively:
  ```typescript
  export class RegisterDto {
    @IsEmail({}, { message: 'Invalid email format' })
    email: string;

    @IsString()
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    @Matches(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/, {
      message: 'Password too weak',
    })
    password: string;
  }
  ```

### Error Response Format
Global exception filter normalizes all errors to:
```json
{
  "error": "Human readable message",
  "statusCode": 400,
  "timestamp": "2026-04-04T00:00:00.000Z"
}
```
For validation errors, include `field` when available:
```json
{
  "error": "Invalid email format",
  "field": "email",
  "statusCode": 400,
  "timestamp": "2026-04-04T00:00:00.000Z"
}
```

### Prisma Queries
- Never use raw SQL without tech lead review
- Always `select` only necessary fields — never return `passwordHash` in responses
- Use Prisma transactions for multi-step writes:
  ```typescript
  await this.prisma.$transaction([
    this.prisma.user.create({ data: { ... } }),
    this.prisma.membership.create({ data: { ... } }),
  ]);
  ```

---

## 5. Frontend Conventions (Next.js)

### Component Structure
```typescript
// 1. Imports (external libraries first, then internal)
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { apiPost } from '@/lib/api';

// 2. Type definitions local to this file
type LoginFormValues = { email: string; password: string };

// 3. Component (named export, not default for non-page components)
export function LoginForm() {
  // hooks at top
  // event handlers
  // return JSX
}
```

### Client vs Server Components
- All components are Server Components by default in Next.js 14 App Router
- Add `'use client'` directive only when the component uses browser APIs, hooks, or event handlers
- Keep `'use client'` boundaries as deep as possible (avoid marking layouts as client)

### Data Fetching
- Server Components: use `fetch()` directly or Prisma (for admin pages not in US-1)
- Client Components: use TanStack Query (`useQuery`, `useMutation`) — never `useEffect` for data fetching
- Mutations always use `useMutation` and invalidate related queries on success

### Zustand Store
- One store per domain: `authStore`, `notificationStore` (future)
- Store contains only UI state that needs to be shared across components
- No API calls in stores — API calls belong in TanStack Query
- Store shape always fully typed:
  ```typescript
  type AuthState = {
    user: { id: string; email: string } | null;
    setUser: (user: AuthState['user']) => void;
    clearUser: () => void;
  };
  ```

### Form Validation
Always use `react-hook-form` + `zod` resolver. Define schema separately:
```typescript
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginValues = z.infer<typeof loginSchema>;
```

### Accessibility
- All form inputs must have associated `<label>` elements
- Error messages linked to inputs via `aria-describedby`
- Interactive elements keyboard accessible
- Use semantic HTML: `<nav>`, `<main>`, `<header>`, `<aside>`, `<section>`

---

## 6. Git Workflow

### Branch Naming
```
us-<number>                   # User story branch (main feature branch)
us-<number>-<short-description>  # If multiple sub-branches needed
fix/<short-description>       # Bug fixes
chore/<short-description>     # Maintenance tasks
```

Examples:
```
us-1
us-1-auth-module
fix/login-cookie-not-cleared
chore/update-prisma-version
```

### Commit Message Format
Follow Conventional Commits:

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**
- `feat`: new feature
- `fix`: bug fix
- `docs`: documentation only
- `style`: formatting, no logic change
- `refactor`: code refactoring
- `test`: adding or updating tests
- `chore`: build process, dependencies
- `ci`: CI/CD changes

**Scope** (optional): module or area affected — `auth`, `frontend`, `docker`, `prisma`, `ci`

**Examples:**
```
feat(auth): add POST /auth/register endpoint
fix(auth): clear cookies on logout
test(auth): add integration test for duplicate email
docs(api): document auth endpoints
chore(docker): add health checks to docker-compose
ci: add coverage threshold gate to CI pipeline
```

Rules:
- Description in lowercase, imperative mood ("add" not "added" or "adds")
- No period at end of description
- Max 72 characters per line
- Reference issue in footer when applicable: `Closes #1`

### Pull Request Rules
- PRs target `main` branch
- PR title follows the same Conventional Commits format
- Required sections in PR description:
  - **What**: What was changed and why
  - **How to test**: Steps to verify the change
  - **Checklist**: Tests pass, lint clean, docs updated if applicable
- Minimum 1 approval required before merge
- CI must pass (all jobs green) before merge is allowed
- No force pushes to `main`

### PR Review Checklist (Reviewer)
- [ ] TypeScript has no `any` usage without justification
- [ ] No secrets or credentials in code
- [ ] Tests added for new behavior
- [ ] Coverage did not decrease
- [ ] Error handling covers failure cases
- [ ] No console.log left in production code
- [ ] API changes reflected in API.md
- [ ] Database changes have migration file

---

## 7. Code Quality Gates

### Pre-commit Hooks (Husky)
Configured in root `package.json` (or per-app). Runs on staged files only:
```
lint-staged:
  "backend/src/**/*.ts": ["eslint --fix", "prettier --write"]
  "frontend/src/**/*.{ts,tsx}": ["eslint --fix", "prettier --write"]
```

### ESLint Rules (Backend)
Extends `@nestjs/eslint-plugin`. Additional rules:
- `no-console: error` (use Winston logger)
- `@typescript-eslint/no-explicit-any: error`
- `@typescript-eslint/explicit-function-return-type: warn`

### ESLint Rules (Frontend)
Extends `next/core-web-vitals`. Additional rules:
- `no-console: warn`
- `@typescript-eslint/no-explicit-any: error`
- `react-hooks/exhaustive-deps: error`

### Prettier Config (both apps)
```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "semi": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

---

## 8. Environment Variables

### Rules
- Never commit `.env` or `.env.local` files
- Always maintain `.env.example` with all required keys and placeholder values
- Access env vars through NestJS `ConfigService` (backend) or `process.env.NEXT_PUBLIC_*` (frontend)
- Backend: all env var access goes through `config/configuration.ts`, never `process.env` directly in services

### Backend Naming
```
DATABASE_URL        # Full Prisma connection string
REDIS_URL           # Redis connection string
JWT_ACCESS_SECRET   # Secret for access token signing
JWT_REFRESH_SECRET  # Secret for refresh token signing
JWT_ACCESS_EXPIRES_IN   # e.g., "15m"
JWT_REFRESH_EXPIRES_IN  # e.g., "7d"
PORT                # App port (default 3001)
NODE_ENV            # development | test | production
CORS_ORIGIN         # Allowed origin(s)
```

### Frontend Naming
All frontend env vars exposed to the browser must be prefixed `NEXT_PUBLIC_`:
```
NEXT_PUBLIC_API_URL  # Backend API base URL
```

---

## 9. Logging

### Backend
Use Winston via NestJS logger. Log format: structured JSON in production, human-readable in development.

Log levels:
- `error`: unhandled exceptions, database failures
- `warn`: deprecated usage, rate limit hits
- `info`: request/response lifecycle (via interceptor), auth events (login, logout, register)
- `debug`: verbose details for local development only

Never log passwords, tokens, or PII.

### Frontend
- Use `console.warn` and `console.error` only — never `console.log` in production builds
- Errors from API calls should be reported to an error tracking service (Sentry — future US)

---

## 10. Testing Standards

### Backend (Jest)
- Unit tests: mock all dependencies with `jest.fn()` or `jest-mock-extended`
- Integration tests: use real PostgreSQL (via Docker service in CI, local Docker in dev)
- File naming: `<name>.spec.ts` adjacent to the file under test
- Coverage threshold: 80% lines, functions, branches, statements (enforced in `jest.config.ts`)
- One `describe` block per class/function, one `it` per behavior

```typescript
describe('AuthService', () => {
  describe('register()', () => {
    it('should hash password before storing', async () => { ... });
    it('should throw 409 when email already exists', async () => { ... });
  });
});
```

### Frontend (Vitest + React Testing Library)
- Test behavior, not implementation — query by role, label, text
- Never test internal state directly
- File naming: `<Component>.test.tsx` in `__tests__/` folder
- Mock `fetch` using `vi.fn()` or `msw`
- Coverage threshold: 80% enforced in `vitest.config.ts`

```typescript
describe('LoginForm', () => {
  it('shows validation error when email is empty', async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole('button', { name: /login/i }));
    expect(screen.getByText(/invalid email/i)).toBeInTheDocument();
  });
});
```

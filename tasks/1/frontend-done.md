# Frontend — US-1 (QA Fix)

## Pages implemented
- No new pages. Fix addresses QA-reported absences.

## Services created/modified
- No service changes.

## Arquivos criados/modificados

### Created
- `/frontend/vitest.config.ts` — Vitest configuration with jsdom environment, React plugin, `@/*` path alias, and setup file pointer
- `/frontend/src/__tests__/setup.ts` — Imports `@testing-library/jest-dom` matchers globally for all tests
- `/frontend/src/__tests__/LoginForm.test.tsx` — Component tests for `LoginForm`
- `/frontend/src/__tests__/authStore.test.ts` — Unit tests for the Zustand `useAuthStore`
- `/frontend/.husky/pre-commit` — Husky hook that runs `lint-staged` before every commit

### Modified
- `/frontend/package.json`
  - Added `"prepare": "husky"` script
  - Added `lint-staged` configuration block (runs ESLint + Prettier on staged `src/**/*.{ts,tsx}` files)
  - Added devDependencies: `husky ^9.1.6`, `lint-staged ^15.2.10`, `@vitejs/plugin-react ^4.3.1`

## Test coverage

### LoginForm.test.tsx (5 tests)
1. Renders email field, password field and submit button
2. Shows `Invalid email format` validation error for a bad email on submit
3. Shows `Password must be at least 8 characters` for a short password on submit
4. Displays `Invalid email or password` server error when the API returns 401 (`ApiError`)
5. Displays `Too many login attempts` server error when the API returns 429
6. Displays `Network error` message when login throws a plain `Error` (non-`ApiError`)

Mocks applied:
- `next/navigation` → `useRouter` returns a no-op `push` spy
- `@/lib/auth` → `login` is a `vi.fn()` — no real HTTP calls
- `@/store/authStore` → `useAuthStore` selector receives a `setUser` spy

### authStore.test.ts (5 tests)
1. Initial state has `user: null`
2. `setUser(user)` stores the user object in state
3. `clearUser()` resets state to `user: null`
4. `setUser(null)` is accepted and clears the user
5. `setUser(newUser)` replaces an existing user

## Observacoes para QA

- Run `npm test` inside `/frontend` to execute both test suites (requires `npm install` first to pull new devDependencies).
- `vitest.config.ts` is now the authoritative test config; no `vitest` key in `package.json` is needed.
- Husky hooks activate after `npm install` (the `prepare` lifecycle script runs `husky` automatically). The `pre-commit` script calls `npx lint-staged` which lints and formats only staged TypeScript/TSX files.
- All mocks are scoped to individual test files — no global mock state leaks between test suites.

# Test Criteria — US-1: ContractIQ MVP Foundation

## Test Strategy

Testing follows a pyramid approach:
1. **Unit Tests** (base): Individual functions, utilities, validators
2. **Integration Tests** (middle): Database interactions, API endpoints
3. **E2E Tests** (top): Critical user flows (login, logout, protected routes)

Target coverage: >= 80% for unit + integration combined.

---

## Backend API Tests

### Health Check
```
GET /health
Expect 200 OK
Expect response: { status: "ok", timestamp: "...", uptime: "..." }
```

### Authentication Endpoints

#### POST /auth/register

**Happy Path:**
```
Request: {
  "email": "newuser@example.com",
  "password": "SecurePass123!"
}
Expect 201 Created
Expect response: {
  "access_token": "eyJhbGciOi...",
  "refresh_token": "eyJhbGciOi...",
  "user": { "id": "uuid", "email": "newuser@example.com" }
}
Expect: HTTP-only cookie set with access_token
```

**Validation Error — Invalid Email:**
```
Request: { "email": "invalid-email", "password": "SecurePass123!" }
Expect 400 Bad Request
Expect response: { "error": "Invalid email format", "field": "email" }
```

**Validation Error — Weak Password:**
```
Request: { "email": "user@example.com", "password": "123" }
Expect 400 Bad Request
Expect response: { "error": "Password too weak", "field": "password" }
```

**Conflict Error — Email Exists:**
```
Request: { "email": "existing@example.com", "password": "SecurePass123!" }
(where existing@example.com already registered)
Expect 409 Conflict
Expect response: { "error": "Email already registered" }
```

**Missing Fields:**
```
Request: { "email": "user@example.com" }
Expect 400 Bad Request
Expect response: { "error": "Missing required field: password" }
```

---

#### POST /auth/login

**Happy Path:**
```
Request: {
  "email": "user@example.com",
  "password": "SecurePass123!"
}
Expect 200 OK
Expect response: {
  "access_token": "eyJhbGciOi...",
  "refresh_token": "eyJhbGciOi...",
  "user": { "id": "uuid", "email": "user@example.com" }
}
Expect: HTTP-only cookie set with access_token
```

**Invalid Credentials — Wrong Password:**
```
Request: {
  "email": "user@example.com",
  "password": "WrongPassword123!"
}
Expect 401 Unauthorized
Expect response: { "error": "Invalid email or password" }
```

**Invalid Credentials — User Not Found:**
```
Request: {
  "email": "nonexistent@example.com",
  "password": "SomePassword123!"
}
Expect 401 Unauthorized
Expect response: { "error": "Invalid email or password" }
```

**Rate Limiting:**
```
Send 6 POST /auth/login requests within 1 minute
Expect first 5 to succeed or fail normally
Expect 6th to return 429 Too Many Requests
Expect response: { "error": "Too many login attempts, try again later" }
```

---

#### POST /auth/logout

**Happy Path:**
```
Request: (with valid access_token in cookie)
Expect 200 OK
Expect response: { "message": "Logged out successfully" }
Expect: HTTP-only cookie cleared
```

**Without Authentication:**
```
Request: (without token)
Expect 401 Unauthorized
```

---

#### POST /auth/refresh

**Happy Path:**
```
Request: { "refresh_token": "eyJhbGciOi..." }
Expect 200 OK
Expect response: {
  "access_token": "eyJhbGciOi...",
  "refresh_token": "eyJhbGciOi..." (new one)
}
```

**Expired Refresh Token:**
```
Request: { "refresh_token": "expired_token" }
Expect 401 Unauthorized
Expect response: { "error": "Refresh token expired" }
```

**Invalid Token:**
```
Request: { "refresh_token": "invalid_signature" }
Expect 401 Unauthorized
Expect response: { "error": "Invalid refresh token" }
```

---

### Protected Endpoints (Example: GET /auth/me)

**With Valid Token:**
```
Request: GET /auth/me
Header: Cookie: access_token=eyJhbGciOi...
Expect 200 OK
Expect response: { "id": "uuid", "email": "user@example.com" }
```

**Without Token:**
```
Request: GET /auth/me
Expect 401 Unauthorized
Expect response: { "error": "Missing authentication token" }
```

**With Expired Token:**
```
Request: GET /auth/me
Header: Cookie: access_token=expired_token
Expect 401 Unauthorized
Expect response: { "error": "Token expired" }
```

**With Invalid Token Signature:**
```
Request: GET /auth/me
Header: Cookie: access_token=tampered_token
Expect 401 Unauthorized
Expect response: { "error": "Invalid token signature" }
```

---

## Backend Unit Tests

### Auth Service
- [ ] `register()` hashes password before storing
- [ ] `register()` returns 400 if password < 8 chars
- [ ] `register()` returns 400 if email invalid format
- [ ] `login()` compares passwords using bcrypt
- [ ] `login()` returns null if user not found
- [ ] `generateTokens()` creates valid JWT with correct payload
- [ ] `validateToken()` rejects expired tokens
- [ ] `validateToken()` rejects tampered signatures

### Database/Prisma
- [ ] User model saves and retrieves from database
- [ ] Unique constraint on email enforced
- [ ] Password field not returned in user queries (select exclusion)
- [ ] Timestamps (createdAt, updatedAt) set automatically

### Validators
- [ ] `validateEmail()` rejects invalid formats
- [ ] `validatePassword()` enforces minimum strength
- [ ] `validatePassword()` accepts strong passwords

---

## Frontend Component Tests

### Login Component (Vitest + React Testing Library)

**Rendering:**
```
- [ ] Component renders without error
- [ ] Email input visible with label "Email"
- [ ] Password input visible with label "Password"
- [ ] Submit button visible with text "Login"
- [ ] Error message section present (hidden initially)
```

**Form Validation:**
```
- [ ] Empty email shows validation error before submit
- [ ] Invalid email format shows validation error
- [ ] Empty password shows validation error
- [ ] Submit disabled while validation errors exist
- [ ] Submit enabled with valid email and password
```

**API Integration:**
```
- [ ] On submit, calls POST /auth/login with email and password
- [ ] Shows loading state while request pending
- [ ] On success, stores tokens (simulated) and navigates to /dashboard
- [ ] On 401, shows error message "Invalid email or password"
- [ ] On 400, shows field-specific validation errors
- [ ] On network error, shows "Network error, try again"
```

**Accessibility:**
```
- [ ] Email input has type="email"
- [ ] Password input has type="password"
- [ ] Submit button is keyboard accessible
- [ ] Error messages associated with form inputs (aria-describedby)
- [ ] Form can be submitted with Enter key
```

---

## Frontend E2E Tests

### Login Flow (Playwright or Cypress)

**Setup:**
```
- Clear browser storage before each test
- Start with fresh database (or reset via API)
- Frontend runs on localhost:3000
- Backend runs on localhost:3001
```

**Test: Successful Login**
```
1. Navigate to http://localhost:3000/login
2. Fill email input with "user@example.com"
3. Fill password input with "SecurePass123!"
4. Click "Login" button
5. Wait for redirect to http://localhost:3000/dashboard
6. Verify dashboard content loads
7. Verify access_token cookie set (inspect storage)
8. Stop test
```

**Test: Invalid Credentials**
```
1. Navigate to http://localhost:3000/login
2. Fill email with "wrong@example.com"
3. Fill password with "WrongPassword123!"
4. Click "Login"
5. Verify error message visible: "Invalid email or password"
6. Verify no redirect (still on login page)
7. Verify no cookies set
```

**Test: Session Persistence**
```
1. Login successfully (steps 1-5 above)
2. Refresh page (F5)
3. Verify still on dashboard (not redirected to login)
4. Verify page content loads
5. Verify user info displays (email address)
```

**Test: Logout**
```
1. Login successfully
2. Click "Logout" button (if visible on dashboard)
3. Verify redirect to http://localhost:3000/login
4. Verify access_token cookie cleared
5. Try to navigate to /dashboard directly
6. Verify redirect back to /login
```

**Test: Protected Route Without Auth**
```
1. Start fresh (clear all storage)
2. Navigate to http://localhost:3000/dashboard
3. Verify redirect to http://localhost:3000/login
4. Verify no 500 errors in console
```

**Test: Client-Side Validation**
```
1. Navigate to http://localhost:3000/login
2. Leave email and password empty
3. Click "Login"
4. Verify form errors show (no API call made)
5. Verify submit button still disabled
```

---

## Docker & Infrastructure Tests

### Container Health Checks

**PostgreSQL:**
```
- [ ] Container starts and is healthy within 30 seconds
- [ ] Port 5432 is accessible
- [ ] Can connect via psql or node driver
- [ ] Database "contractiq_dev" exists
```

**Redis:**
```
- [ ] Container starts and is healthy within 30 seconds
- [ ] Port 6379 is accessible
- [ ] Can connect via redis-cli
- [ ] PING returns PONG
```

**Backend:**
```
- [ ] Container builds without errors
- [ ] Container starts within 10 seconds
- [ ] GET /health returns 200
- [ ] Database migrations run automatically
- [ ] Can connect to PostgreSQL and Redis
```

**Frontend:**
```
- [ ] Container builds without errors
- [ ] Container starts within 10 seconds
- [ ] Listens on port 3000
- [ ] Can fetch next.config.js (basic connectivity)
```

### Docker Compose Integration

```
- [ ] docker compose up starts all services
- [ ] All 4 containers healthy within 30 seconds
- [ ] Frontend accessible on localhost:3000
- [ ] Backend accessible on localhost:3001
- [ ] No hanging processes on docker compose down
- [ ] Volume mounts work (code changes reflect in container)
```

---

## Coverage Goals

| Layer | Target | Tool |
|-------|--------|------|
| Backend Unit | >= 80% | Jest |
| Backend Integration | >= 70% | Jest + database |
| Frontend Component | >= 80% | Vitest + RTL |
| E2E | Critical paths only | Playwright/Cypress |
| **Overall** | **>= 80%** | Combined report |

---

## Continuous Integration Validation

All tests must:
1. Pass locally (`npm test`)
2. Pass in GitHub Actions CI
3. Show coverage report
4. Block merge if coverage drops below 80%
5. Block merge if any test fails
6. Block merge if lint errors exist

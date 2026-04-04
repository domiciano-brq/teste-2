# ContractIQ — API Reference

## Overview

- **Base URL (local)**: `http://localhost:3001/api`
- **Base URL (production)**: `https://api.contractiq.com/api` (future)
- **Protocol**: HTTPS (enforced in production; HTTP allowed in local development)
- **Authentication**: HTTP-only cookies (`access_token`) set by the server on login/register
- **Content-Type**: `application/json` for all requests and responses
- **Auto-generated docs**: `GET /api/docs` (Swagger UI, available in non-production environments)

---

## Standard Error Response Format

All 4XX and 5XX responses follow this structure:

```json
{
  "error": "Human readable error message",
  "statusCode": 400,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

For validation errors that are field-specific, `field` is included:

```json
{
  "error": "Invalid email format",
  "field": "email",
  "statusCode": 400,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

### Common HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200  | OK — request succeeded |
| 201  | Created — resource created successfully |
| 400  | Bad Request — validation error or missing field |
| 401  | Unauthorized — missing, expired, or invalid token |
| 403  | Forbidden — authenticated but not authorized |
| 409  | Conflict — resource already exists |
| 429  | Too Many Requests — rate limit exceeded |
| 500  | Internal Server Error — unexpected server error |

---

## Authentication

All protected endpoints require the `access_token` HTTP-only cookie, which is set automatically by the server on login and register. The cookie is sent automatically by the browser when `credentials: 'include'` is used in fetch calls.

**Cookie properties:**
```
access_token
  httpOnly: true
  secure: true (production), false (development)
  sameSite: Lax
  maxAge: 900000 (15 minutes)
  path: /
```

---

## Endpoints

---

### GET /health

Liveness check. No authentication required.

**Request:**
```
GET /api/health
```

**Response 200:**
```json
{
  "status": "ok",
  "timestamp": "2026-04-04T12:00:00.000Z",
  "uptime": 42.357
}
```

---

### POST /auth/register

Creates a new user account. On success, sets `access_token` and `refresh_token` HTTP-only cookies.

**Password requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one digit
- At least one special character

**Request:**
```
POST /api/auth/register
Content-Type: application/json
```

**Body:**
```json
{
  "email": "newuser@example.com",
  "password": "SecurePass123!"
}
```

**Response 201 — Success:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "newuser@example.com"
  }
}
```

Set-Cookie headers:
```
Set-Cookie: access_token=eyJ...; HttpOnly; SameSite=Lax; Path=/; Max-Age=900
Set-Cookie: refresh_token=eyJ...; HttpOnly; SameSite=Lax; Path=/api/auth/refresh; Max-Age=604800
```

**Response 400 — Invalid email:**
```json
{
  "error": "Invalid email format",
  "field": "email",
  "statusCode": 400,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 400 — Weak password:**
```json
{
  "error": "Password too weak",
  "field": "password",
  "statusCode": 400,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 400 — Missing field:**
```json
{
  "error": "Missing required field: password",
  "field": "password",
  "statusCode": 400,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 409 — Email already exists:**
```json
{
  "error": "Email already registered",
  "statusCode": 409,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

---

### POST /auth/login

Authenticates a user. Rate limited to 5 attempts per minute per IP. On success, sets `access_token` and `refresh_token` HTTP-only cookies.

**Request:**
```
POST /api/auth/login
Content-Type: application/json
```

**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```

**Response 200 — Success:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "email": "user@example.com"
  }
}
```

Set-Cookie headers (same as register).

**Response 401 — Invalid credentials:**
```json
{
  "error": "Invalid email or password",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

Note: The same message is returned whether the email does not exist or the password is wrong. This prevents email enumeration.

**Response 429 — Rate limit exceeded:**
```json
{
  "error": "Too many login attempts, try again later",
  "statusCode": 429,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

---

### POST /auth/logout

Invalidates the current session. Requires valid `access_token` cookie. Clears both cookies and removes the refresh token from Redis.

**Request:**
```
POST /api/auth/logout
Cookie: access_token=eyJ...
```

**Body:** None

**Response 200 — Success:**
```json
{
  "message": "Logged out successfully"
}
```

Set-Cookie headers (clearing cookies):
```
Set-Cookie: access_token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0
Set-Cookie: refresh_token=; HttpOnly; SameSite=Lax; Path=/api/auth/refresh; Max-Age=0
```

**Response 401 — No token:**
```json
{
  "error": "Missing authentication token",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

---

### POST /auth/refresh

Issues a new `access_token` and rotated `refresh_token`. The old refresh token is invalidated in Redis (rotation prevents replay attacks).

**Request:**
```
POST /api/auth/refresh
Content-Type: application/json
```

**Body:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response 200 — Success:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

New Set-Cookie headers are set with the new tokens.

**Response 401 — Token expired:**
```json
{
  "error": "Refresh token expired",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 401 — Invalid token:**
```json
{
  "error": "Invalid refresh token",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

---

### GET /auth/me

Returns the authenticated user's profile. Protected — requires valid `access_token` cookie.

**Request:**
```
GET /api/auth/me
Cookie: access_token=eyJ...
```

**Response 200 — Success:**
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email": "user@example.com",
  "createdAt": "2026-04-04T12:00:00.000Z"
}
```

**Response 401 — Missing token:**
```json
{
  "error": "Missing authentication token",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 401 — Expired token:**
```json
{
  "error": "Token expired",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

**Response 401 — Tampered token:**
```json
{
  "error": "Invalid token signature",
  "statusCode": 401,
  "timestamp": "2026-04-04T12:00:00.000Z"
}
```

---

## JWT Token Structure

### Access Token Payload
```json
{
  "sub": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email": "user@example.com",
  "iat": 1743724800,
  "exp": 1743725700
}
```

- `sub`: User UUID (primary key)
- `email`: User email
- `iat`: Issued at (Unix timestamp)
- `exp`: Expires at (Unix timestamp, 15 minutes after `iat`)

### Refresh Token Payload
```json
{
  "sub": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "iat": 1743724800,
  "exp": 1744329600
}
```

- `exp`: 7 days after `iat`

---

## Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| POST /auth/login | 5 requests | 60 seconds per IP |
| POST /auth/register | 10 requests | 60 seconds per IP |
| All other endpoints | 100 requests | 60 seconds per IP |

When rate limit is exceeded, the response includes:
```
HTTP/1.1 429 Too Many Requests
Retry-After: 60
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1743724860
```

---

## CORS

In development, the backend accepts requests from `http://localhost:3000` with `credentials: true`. Other origins are rejected.

In production, `CORS_ORIGIN` environment variable specifies the allowlisted origin.

Frontend must always include `credentials: 'include'` in fetch calls to send cookies cross-origin:
```typescript
fetch('http://localhost:3001/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ email, password }),
});
```

---

## Versioning

This API is currently unversioned (v1 implicit). Future versioning will use the `Accept` header:
```
Accept: application/vnd.contractiq.v2+json
```

No breaking changes will be introduced without a version bump and deprecation notice.

---

## OpenAPI / Swagger

Swagger UI is available at `GET /api/docs` in `development` and `test` environments.

The OpenAPI JSON spec is available at `GET /api/docs-json`.

Not available in `production` (`NODE_ENV=production` disables it).

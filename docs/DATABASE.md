# Database Documentation — ContractIQ

## Overview

ContractIQ uses **PostgreSQL 15** as its primary database, managed through **Prisma ORM**. The schema is defined in `/backend/prisma/schema.prisma` and all structural changes are applied via Prisma migrations.

## Schema

### Tables

#### `User`

Stores registered users of the platform.

| Column         | Type        | Constraints                  | Description                    |
|----------------|-------------|------------------------------|--------------------------------|
| `id`           | `TEXT`      | PRIMARY KEY, UUID default    | Unique identifier              |
| `email`        | `TEXT`      | UNIQUE, NOT NULL             | User email (login credential)  |
| `passwordHash` | `TEXT`      | NOT NULL                     | bcrypt hash of the password    |
| `name`         | `TEXT`      | nullable                     | Display name                   |
| `createdAt`    | `TIMESTAMP` | DEFAULT now()                | Record creation timestamp      |
| `updatedAt`    | `TIMESTAMP` | auto-updated                 | Last update timestamp          |

#### `Organization`

Represents a tenant/workspace within the platform.

| Column      | Type        | Constraints               | Description                          |
|-------------|-------------|---------------------------|--------------------------------------|
| `id`        | `TEXT`      | PRIMARY KEY, UUID default | Unique identifier                    |
| `name`      | `TEXT`      | NOT NULL                  | Display name of the organization     |
| `slug`      | `TEXT`      | UNIQUE, NOT NULL          | URL-safe identifier                  |
| `plan`      | `TEXT`      | DEFAULT 'free'            | Subscription plan (free, pro, etc.)  |
| `createdAt` | `TIMESTAMP` | DEFAULT now()             | Record creation timestamp            |
| `updatedAt` | `TIMESTAMP` | auto-updated              | Last update timestamp                |

#### `Membership`

Junction table linking users to organizations with a role.

| Column           | Type        | Constraints                               | Description                    |
|------------------|-------------|-------------------------------------------|--------------------------------|
| `id`             | `TEXT`      | PRIMARY KEY, UUID default                 | Unique identifier              |
| `userId`         | `TEXT`      | NOT NULL, FK -> User.id                   | Reference to the user          |
| `organizationId` | `TEXT`      | NOT NULL, FK -> Organization.id           | Reference to the organization  |
| `role`           | `Role`      | DEFAULT 'MEMBER'                          | User role within the org       |
| `createdAt`      | `TIMESTAMP` | DEFAULT now()                             | Record creation timestamp      |

Unique constraint: `(userId, organizationId)` — a user can only have one membership per organization.

### Enum: `Role`

| Value    | Description                                       |
|----------|---------------------------------------------------|
| `OWNER`  | Full administrative access, can delete org        |
| `ADMIN`  | Can manage members and settings                   |
| `MEMBER` | Standard access (default upon invitation/join)    |

## Relationships

```
User (1) ----< Membership (N) >---- Organization (1)
```

- A `User` can belong to multiple `Organization`s through `Membership`.
- An `Organization` can have multiple `User`s through `Membership`.
- Each `Membership` record holds the `role` of that user in that organization.

## Running Migrations

### Apply pending migrations (production / CI)

```bash
cd backend
npx prisma migrate deploy
```

This applies all migration files in `/backend/prisma/migrations/` that have not yet been applied. Safe to run multiple times (idempotent).

### Create a new migration (development)

After modifying `/backend/prisma/schema.prisma`:

```bash
cd backend
npx prisma migrate dev --name describe_your_change
```

This will:
1. Generate a new SQL migration file under `/backend/prisma/migrations/<timestamp>_describe_your_change/migration.sql`
2. Apply it to the development database
3. Regenerate the Prisma client

Always commit the generated migration file alongside the schema change.

### Reset the database (development only)

```bash
cd backend
npx prisma migrate reset
```

This drops all tables, re-applies all migrations from scratch, and runs the seed script. Do NOT run in production.

### View migration status

```bash
cd backend
npx prisma migrate status
```

## Seed Data

The seed script is located at `/backend/prisma/seed.ts`.

Run it manually:

```bash
cd backend
npx prisma db seed
```

Or automatically via:

```bash
npx prisma migrate reset   # resets and seeds in one step
```

The seed script creates sample data useful for local development and testing (e.g., a default admin user and an example organization).

## Indexes

The following indexes are defined in the schema:

| Table          | Column(s)                         | Type   | Purpose                         |
|----------------|-----------------------------------|--------|---------------------------------|
| `User`         | `email`                           | UNIQUE | Fast login lookup, uniqueness   |
| `Organization` | `slug`                            | UNIQUE | URL routing, uniqueness         |
| `Membership`   | `(userId, organizationId)`        | UNIQUE | Prevents duplicate memberships  |

## Foreign Key Behavior

| Constraint                         | Behavior    |
|------------------------------------|-------------|
| `Membership.userId -> User.id`     | RESTRICT    |
| `Membership.organizationId -> Org` | RESTRICT    |

Both foreign keys use `RESTRICT` on delete — you must remove memberships before deleting a user or organization.

## Environment Variable

The database connection string is configured via `DATABASE_URL` in `/backend/.env`:

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
```

See `/backend/.env.example` for the full list of required variables.

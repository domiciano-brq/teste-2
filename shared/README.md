# shared/

This directory contains shared TypeScript types, constants, and utilities that are consumed by both the `frontend` and `backend` packages.

## Structure

```
shared/
  src/
    types/
      index.ts    # Shared TypeScript type definitions
```

## Usage

Import shared types directly from `shared/src/types` in either package. In a monorepo setup with path aliases or package links, you may configure `tsconfig.json` to resolve the `@contractiq/shared` module from this directory.

## Contents

- **types/index.ts** — Common domain types shared across frontend and backend (e.g., Role enum, API response shapes, pagination types).

## Guidelines

- Only place code here that is genuinely needed by more than one package.
- Keep this package free of framework-specific dependencies (no NestJS, no React).
- All exports must be TypeScript-compatible with both `frontend` and `backend` tsconfig settings.

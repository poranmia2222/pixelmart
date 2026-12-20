# 00 — Decision Update (Overrides)

**Date:** 2026-12-21  
**Status:** Approved by user instruction

This note overrides earlier planning assumptions where they conflict.

## Overrides

1. **Authentication:** Use **JWT-based auth** (custom Express auth) instead of Better Auth.
   - API issues and verifies JWTs.
   - Passwords are hashed server-side (bcrypt/argon2).
   - Protected Express routes verify JWT and attach the authenticated user.
   - Role/blocked checks remain server-side (`requireAuth`, `requireRole`, `requireNotBlocked`).
   - Token model/storage must be finalized before implementation (recommended: access + refresh tokens in `httpOnly` cookies).

2. **Package manager:** Use **npm** (not pnpm).
   - Use `package-lock.json`.
   - If monorepo/workspace tooling is used, prefer npm workspaces; otherwise keep simple root-level scripts.
   - Commands/docs should reference `npm`, not `pnpm`.

## Impacted docs

- `02-system-architecture.md`: replace Better Auth references with JWT auth flow.
- `03-monorepo-structure.md`: replace pnpm workspace references with npm.
- `05-auth-and-authorization.md`: replace Better Auth design with JWT design (to be revised in detail before auth implementation).
- `06-api-plan.md`, `08-backend-modules.md`, `09-security.md`, `10-roadmap.md`, `12-deployment.md`: treat Better Auth mentions as JWT-based auth.

## Confirmed constraints (unchanged)

- No marketplace feature implementation before stable foundation.
- Preserve working backend/frontend foundation.
- Do not expose secrets.
- Keep root structure unchanged unless explicitly approved.

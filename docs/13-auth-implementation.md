# 13 — Better Auth Implementation (Foundation)

## Overview

PixelMart uses **Better Auth** for authentication.

- **Server:** Better Auth configured in `api/src/config/auth.ts` and mounted in `api/src/app.ts`.
- **Client:** Better Auth React client in `web/src/lib/auth-client.ts`.
- **Database:** MongoDB via Better Auth MongoDB adapter (`better-auth/adapters/mongodb`) using the existing Mongoose connection (`mongoose.connection.db` + `mongoose.connection.getClient()`).
- **Business data:** Mongoose remains used for PixelMart business models.

This avoids a duplicate MongoDB connection and keeps a single canonical user record in the Better Auth `user` collection.

## Configuration

### Backend

- `api/src/config/env.ts` validates/loads auth env vars (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEB_URL`, `TRUSTED_ORIGINS`).
- `api/src/config/auth.ts` creates the Better Auth instance lazily (`getAuth()`) after MongoDB connects.
- `api/src/app.ts` mounts Better Auth before JSON body parsing:

```ts
app.all("/api/auth/*splat", (req, res) => toNodeHandler(getAuth())(req, res));
```

### Frontend

- `web/src/lib/auth-client.ts` creates the client with `baseURL = NEXT_PUBLIC_API_URL` and `credentials: "include"`.
- Auth pages: `web/src/app/register/page.tsx`, `web/src/app/login/page.tsx`.
- Session example/protected UI: `web/src/app/dashboard/page.tsx`.

## User model / roles

Better Auth `user.additionalFields`:

- `role` (`string`, required, default `"buyer"`, `input: false`)
- `isBlocked` (`boolean`, required, default `false`, `input: false`)

### Role rules

- New registrations default to `buyer`.
- Users cannot set `role` or `isBlocked` through sign-up/update input.
- Role changes are server-controlled (no public role-update endpoint).
- Admin bootstrap is manual: `npm run promote-admin -- user@example.com` (promotes an existing registered user).

## Session & authorization middleware

- `api/src/middlewares/verifyToken.ts` (`requireAuth.ts` remains a compatibility re-export) verifies the Better Auth session using `auth.api.getSession({ headers: fromNodeHeaders(req.headers) })`. Better Auth uses secure session cookies (and can accept supported bearer/session credentials); this backend does not independently decode a JWT or trust a client-supplied identity.
- `api/src/middlewares/verifyRole.ts` provides reusable role middleware. `verifyAdmin`, `verifySeller`, and `verifyBuyer` are available as named exports; `verifyAdmin.ts`, `verifySeller.ts`, and `verifyBuyer.ts` provide direct default imports. `requireRole.ts` remains a compatibility re-export.
- The Express backend never accepts `userId` or `role` from request bodies/queries as authentication. Identity and role come only from the canonical Better Auth session/user returned by `getSession` and are assigned to `req.authUser`/`req.authSession`.
- `api/src/middlewares/requireNotBlocked.ts` denies blocked users.
- Protected route chains should use `verifyToken` (or `requireAuth`) before role middleware and ownership checks.

### Request and response behavior

- Missing, invalid, or expired Better Auth sessions return `401 INVALID_OR_EXPIRED_SESSION`.
- Authenticated users without the required role return `403 FORBIDDEN`.
- Blocked authenticated users return `403 ACCOUNT_BLOCKED`.
- Resource ownership is checked in protected services/controllers against `req.authUser.id` (not request body/query user identifiers). For example, buyers may update/delete only their own reviews, sellers may modify only products/orders belonging to their seller account, and users cannot review their own product.

### Express verification flow

1. Better Auth sets/validates an HTTP-only session cookie through `/api/auth/*`.
2. `verifyToken` converts Express Node headers with `fromNodeHeaders` and calls the canonical Better Auth `getSession` API.
3. Better Auth resolves and validates the session, loads the canonical user, and applies configured session expiry/cookie-cache behavior.
4. `verifyToken` places only the server-verified session and user on `req.authSession` and `req.authUser`.
5. Role middleware compares `req.authUser.role`; controller/service ownership logic compares resource ownership with `req.authUser.id`.

Better Auth session expiry and invalidation are handled by Better Auth. Missing or invalid sessions are indistinguishable at this middleware boundary and return 401; infrastructure/auth service failures are passed to Express error handling rather than being converted to authentication failures.

Protected test endpoints:

- `GET /api/v1/auth/me` (authenticated, non-blocked)
- `GET /api/v1/auth/buyer/ping` (authenticated, non-blocked)
- `GET /api/v1/auth/admin/ping` (admin only)

## Security notes

- Password handling is delegated to Better Auth (no manual password storage).
- Cookies are configured as `httpOnly`, `sameSite=lax`, `secure` in production.
- CORS is configured with explicit origins and `credentials: true`.
- Better Auth trusted origins are configured from env.
- No secrets are stored in frontend env vars.

## Environment variables

API:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET` (32+ chars)
- `BETTER_AUTH_URL`
- `WEB_URL`
- `TRUSTED_ORIGINS` (optional, comma-separated)

Web:

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_APP_URL`

## Manual test checklist

1. Register a new user (`/register`).
2. Confirm default role is `buyer` (`/dashboard` or `/api/v1/auth/me`).
3. Log in (`/login`).
4. Access protected API with session (`/api/v1/auth/me`).
5. Access protected API without session (expect 401).
6. Log out.
7. Verify session is invalid (protected endpoint returns 401).
8. Verify buyer cannot access `/api/v1/auth/admin/ping` (403).
9. Set `isBlocked=true` for a user (DB/admin operation) and verify protected routes are denied (403).
10. Attempt to send `role`/`isBlocked` in sign-up payload (should be ignored by Better Auth config).

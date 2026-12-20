# 00 — Decision Update (Auth / Package Manager)

**Date:** 2026-12-21  
**Status:** Approved by user instruction

## Final decisions (override previous notes)

1. **Authentication:** Use **Better Auth** (official Express integration + Next.js client) instead of custom JWT auth.
   - Better Auth server is configured on the Express API.
   - Better Auth client is configured in Next.js.
   - MongoDB adapter uses the existing Mongoose connection's DB/client (no duplicate DB connection).
   - Better Auth user IDs are treated as strings.
   - Mongoose remains the ORM for PixelMart business collections.

2. **Package manager:** **npm** is used for installs/scripts in the current workspace.

## Implementation notes

- Email + password auth enabled.
- Default role on registration: `buyer` (enforced via Better Auth `user.additionalFields.role` with `input: false`).
- `isBlocked` is stored on the user (`input: false`) and enforced by API middleware on protected routes.
- Admin provisioning is manual/controlled via `npm run promote-admin -- user@example.com` (no hardcoded credentials).

## Superseded

- `docs/00-decision-update-jwt-npm.md` is superseded by this decision.

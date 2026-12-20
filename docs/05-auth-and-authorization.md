# 05 — Authentication & Authorization Design

> **Update (2026-12-21):** Auth is implemented with **Better Auth** (Express server integration + Next.js client + MongoDB adapter). The RBAC/blocked-user rules below remain valid. See `docs/00-decision-update-auth.md` for the final decision summary.

## 1. Goals

- Use Better Auth as the single authentication system.
- Keep one canonical user record (no duplicates).
- Enforce role-based access control (RBAC) and blocked-user rules on every protected API action.
- Make authorization server-side and deny-by-default.

## 2. Authentication architecture

### 2.1 Components

| Component | Responsibility |
|---|---|
| **Better Auth server** (Express, `apps/api`) | Auth endpoints, session creation/validation, password hashing, account storage, user record storage. |
| **Better Auth MongoDB adapter** | Persists Better Auth collections in MongoDB. |
| **Better Auth client** (Next.js, `apps/web`) | Sign-up/sign-in/sign-out/session calls to API auth endpoints. |
| **API session middleware** | Resolves current session/user for protected `/api/v1/*` routes. |

### 2.2 Endpoint mounting

- Mount Better Auth handler at `/api/auth/*` on the Express app (before business routes as appropriate).
- Business API remains under `/api/v1/*`.
- Web Better Auth client is configured with the API base URL (e.g., `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_AUTH_URL`).

**Decision:** Host Better Auth on the Express API (not Next.js route handlers).
- **Rationale:** Confirmed requirement; single backend owns auth and business authorization; simplifies session verification for API routes.
- **Assumption:** CORS and cookies are configured for cross-origin web/API in local dev (different ports) and same-site/controlled domains in production.

### 2.3 Session strategy

- Use Better Auth's built-in session mechanism (cookie-based session).
- API validates session on each protected request by calling Better Auth server-side session API (`getSession` / equivalent) with request headers.
- Do not trust client-provided role/user IDs.

**Cookie/CORS decisions (assumption, needs confirmation):**
- Local dev: web `http://localhost:3000`, API `http://localhost:5000`; CORS allows web origin with `credentials: true`; cookies set with `SameSite=Lax` (or `None; Secure` where required).
- Production: prefer same-site subdomains (e.g., `app.pixelmart.com` / `api.pixelmart.com`) to simplify cookies.

## 3. Canonical user record (critical)

### 3.1 The problem

- Better Auth stores users in its own MongoDB collection.
- PixelMart business domain also needs a "users" concept (role, blocked status, seller profile).
- Requirement: **avoid duplicate user records** and **do not assume Better Auth records are automatically Mongoose models**.

### 3.2 Decision (recommended)

**Use the Better Auth `user` collection as the single canonical user record.** Extend it with PixelMart fields using Better Auth `user.additionalFields`.

Planned additional fields:
- `role`: string enum (`buyer` default) — defaulted server-side.
- `isBlocked`: boolean (`false` default).
- `sellerProfile`: optional object (storeName, bio, website, etc.) — set on seller approval.

**How business code accesses user data:**
- **Auth/session checks:** through Better Auth server APIs (canonical).
- **Business reads/updates (admin user list, block/unblock, role change on approval):** through a dedicated `UserRepository`/`UserModel` that maps to the Better Auth user collection.
- The Mongoose model (if used) is treated as a **controlled access layer** over the same collection, not as the auth source of truth. It must not redefine auth-managed internals inconsistently.
- Sensitive/auth-owned fields (`email`, `emailVerified`, password/account internals) are not modified by business endpoints except through Better Auth flows.

**Rationale:**
- No duplicate records.
- Role/block are available in session/user payload for fast authorization.
- Keeps admin/seller workflows simple.

**Constraints:**
- Mongoose schema for `user` must be aligned carefully with Better Auth's stored shape and marked as a limited business view.
- Do not use Mongoose hooks that conflict with Better Auth writes.
- Prefer Better Auth `updateUser`/admin APIs for fields Better Auth owns when available.

### 3.3 Alternatives considered

| Option | Verdict | Why |
|---|---|---|
| Separate `users` business collection + Better Auth `user` | Rejected | Duplicates user records / split-brain risk. |
| Only Better Auth collection, no Mongoose model | Possible | Simple but awkward for admin listing/queries; can use native Mongo driver/adapter queries instead. |
| Better Auth `user` + separate `sellerProfiles` collection | Acceptable fallback | Use if seller profile becomes complex. No duplicate user record (profile is separate entity keyed by userId). |

## 4. Registration & role assignment

- Registration is handled by Better Auth sign-up.
- `role` defaults to `"buyer"` via Better Auth additional field default / hook.
- The API never accepts `role`, `isBlocked`, or admin privileges from client registration/profile input.
- Admin role is assigned only by:
  - a controlled seed script (local/bootstrap), or
  - direct DB/admin operation in a trusted environment.
  (Assumption; see unresolved.)

## 5. Authorization (RBAC)

### 5.1 Roles

- `buyer`: default authenticated user.
- `seller`: buyer-approved seller.
- `admin`: platform administrator.

### 5.2 Permission matrix (summary)

| Action | Public | Buyer | Seller | Admin |
|---|---:|---:|---:|---:|
| Browse approved products/categories | yes | yes | yes | yes |
| Register/sign in | yes | - | - | - |
| View/update own profile | no | yes | yes | yes |
| Apply to become seller | no | yes | no (already seller) | no |
| Manage own products | no | no | yes | no (admin moderates separately) |
| View own orders/downloads | no | yes | yes | yes |
| Create review for purchased product | no | yes | yes (if buyer of other product, not own) | optional (discouraged) |
| Moderate seller applications | no | no | no | yes |
| Moderate products | no | no | no | yes |
| Manage categories | no | no | no | yes |
| Block/unblock users | no | no | no | yes |
| View all orders | no | no | no | yes |

### 5.3 Enforcement layers

1. **`requireAuth`** — resolves Better Auth session; attaches `req.user` and `req.session`; 401 if missing.
2. **`requireNotBlocked`** — denies blocked users (403) for authenticated actions.
3. **`requireRole(...roles)`** — checks `req.user.role`; 403 if not allowed.
4. **Resource ownership checks** (service layer) — seller can only mutate own products; buyer can only access own orders/downloads/reviews.

**Decision:** Deny by default. Every `/api/v1` route is explicitly classified as public or protected.
- **Rationale:** Prevents accidental exposure when adding routes.

## 6. Blocked-user behavior

- `isBlocked` is checked after session resolution on protected routes.
- Blocked users cannot perform authenticated actions (create/update/purchase/review/download/apply/admin actions).
- Public read endpoints (approved product listing/detail, categories) remain accessible without auth; blocked users are effectively "logged out" for actions.
- Optional: invalidate sessions on block (recommended). **Assumption:** implement session invalidation or enforce DB check on every request.

## 7. Seller-application authorization

- Create application: authenticated, not blocked, role `buyer`, no existing pending application.
- List/review applications: admin only.
- Approve: admin only; transitions application to approved; sets user role to `seller`; stores seller profile.
- Reject: admin only; stores reason.

## 8. Product authorization

- Create: seller only, not blocked. Server forces `status="pending"`, ignores client-supplied status/moderation fields.
- Update: seller owns product, not blocked. Server controls status transitions.
- Moderate (approve/reject): admin only.
- Public read: only `approved` products.
- Seller read own products: seller only (includes pending/rejected/archived).

## 9. Order/download/review authorization

- Checkout/create payment: authenticated buyer/seller-as-buyer, not blocked.
- View orders: buyer sees own; seller sees own sales; admin sees all.
- Download: authenticated, not blocked, paid order belonging to user (or admin override if decided).
- Review create: authenticated, not blocked, paid order exists for product, not product seller, no existing review by buyer for product.

## 10. Web route protection

- Next.js middleware / server-side guards protect dashboard routes (`/account`, `/seller`, `/admin`).
- UI guards are UX only; API remains the security boundary.
- Better Auth session is checked server-side in layouts/pages where needed.

## 11. Confirmed vs assumptions

### Confirmed
- Better Auth server on Express; Better Auth client in Next.js.
- Better Auth MongoDB adapter.
- Express routes verify authenticated sessions.
- Role-based authorization.
- String IDs for Better Auth users.
- No duplicate user records.
- Do not assume Better Auth records are Mongoose models.

### Assumptions
- A-1: Email + password auth is the v1 method.
- A-2: Admin bootstrap via seed script using env-provided credentials.
- A-3: Session invalidation on block is implemented by checking user `isBlocked` on every protected request (minimum) and optionally revoking sessions.
- A-4: CORS/cookie config will support local cross-port dev.

## 12. Unresolved questions

1. Do we need email verification before purchase/seller application?
2. Should admins be able to demote a seller back to buyer?
3. Should blocking a seller also archive/hide their approved products automatically?
4. Do we need rate limiting on auth endpoints (recommended, but adds middleware choice)?
5. Which Better Auth plugins/features are in scope (username, magic link, OAuth)? (Recommendation: email/password only for v1.)

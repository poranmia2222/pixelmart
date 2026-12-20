# 02 — System Architecture

## 1. High-level architecture

PixelMart uses a **separated frontend/backend monorepo**: a Next.js web app (UI, SSR/RSC, Better Auth client) and an Express API (business logic, Better Auth server, integrations). MongoDB is the single system of record. External services are accessed only through the API (except Better Auth client calls to auth endpoints hosted by the API).

```text
+---------------------------+            HTTPS/JSON            +-------------------------------+
|      Web (Next.js)        | <-----------------------------> |        API (Express)          |
|  App Router, TS, Tailwind |   cookies (session) + CORS      |  TS, Mongoose, Better Auth    |
|  shadcn/ui, Better Auth   |                                 |  /api/v1/*  +  /api/auth/*    |
+---------------------------+                                 +---------------+---------------+
          |                                                                   |
          | public image URLs (display only)                                  | server-side only
          v                                                                   v
+-------------------+     +-----------+  +-----------+  +----------------+  +------------------+
|      ImgBB        |     |  MongoDB  |  |  Stripe   |  | Private Object |  |   AI Provider    |
| public images     |     |  data     |  | payments  |  | Storage (S3)   |  | recommendations  |
+-------------------+     +-----------+  +-----------+  +----------------+  +------------------+
```

### Request flows (key)

1. **Public browse:** Web → `GET /api/v1/products?...` → API queries MongoDB (approved only) → returns paginated JSON → Web renders.
2. **Auth:** Web Better Auth client → ` /api/auth/*` (Express, Better Auth handler) → MongoDB (Better Auth collections) → session cookie.
3. **Protected action:** Web sends request with credentials (cookie) → API session middleware resolves user → role/block guard → business handler.
4. **Purchase:** Web requests checkout → API creates Stripe PaymentIntent/Checkout Session (server-side) → buyer pays on Stripe → Stripe webhook hits API → API verifies signature → creates/marks order paid → grants entitlement.
5. **Download:** Web requests download → API verifies session + paid order ownership → generates short-lived signed URL from private storage → returns redirect/URL (never raw storage key).
6. **AI recommendations:** Web requests recommendations → API builds safe prompt/context from catalog data → calls AI provider with server-side key → maps response to product IDs → returns products.

## 2. Architecture style & boundaries

- **Style:** Modular monolith (single Express API) with feature modules. This is the right size for PixelMart v1; no microservices.
- **Frontend responsibility:** Presentation, routing, forms, optimistic/interactive UX, calling API/auth endpoints. No business-rule enforcement that matters for security.
- **Backend responsibility:** All business rules, authorization, payment verification, file access control, AI calls, data validation.
- **Integration boundary rule:** Secrets and privileged operations (Stripe secret/webhook, ImgBB API key, storage credentials, AI key) live only in the API.

## 3. Key technical decisions

| Decision | Choice | Rationale | Alternatives |
|---|---|---|---|
| Frontend framework | Next.js (App Router) | Confirmed requirement; good SSR/SEO for catalog pages, file-based routing, React ecosystem. | SPA (rejected: weaker SEO/initial load for catalog). |
| Backend framework | Express + TypeScript | Confirmed; simple, explicit, easy to host as a standalone API. | Next.js API routes (rejected: requirement specifies Express; separation keeps concerns clear). |
| DB access | Mongoose for business collections | Confirmed; schema validation, hooks, indexes, familiar model layer. | Native MongoDB driver only (viable but more boilerplate). |
| Auth | Better Auth (server on Express, client on Next.js) | Confirmed; handles sessions, password hashing, CSRF-safe flows, extensible. | Custom JWT auth (rejected: more security surface). |
| API style | REST JSON under `/api/v1` | Simple, cacheable, matches CRUD domain; easy to test. | GraphQL/tRPC (unnecessary complexity). |
| Validation | Zod (request schemas) at API boundary | Lightweight, TS-friendly, prevents malformed input. (Assumption — see unresolved.) | Joi/express-validator. |
| File upload handling | Multer memory/disk temp + server-side upload to ImgBB/private storage | Keeps keys/credentials server-side; supports validation. | Direct browser-to-storage signed upload (possible later; more complex). |
| Private storage | S3-compatible object storage via an abstraction | Provider-agnostic, supports signed URLs, production-grade. | Local disk (not production-scalable). |
| Payments | Stripe (PaymentIntents or Checkout Sessions) + webhooks | Confirmed; secure server-side verification. | Other PSPs (out of scope). |
| AI | Server-side provider call behind `recommendations` service | Confirmed; hides key, allows fallback. | Client-side AI call (forbidden). |
| State management (web) | Server Components + fetch + small client state; TanStack Query optional for client-heavy dashboards | Keeps complexity low; RSC fits catalog pages. | Heavy global store (unnecessary). |

## 4. Runtime & environment topology

| Environment | Web | API | MongoDB | Storage/Stripe/ImgBB/AI |
|---|---|---|---|---|
| Local dev | `localhost:3000` | `localhost:5000` | Local MongoDB or Atlas dev cluster | Test/sandbox keys; local MinIO optional for S3 |
| Staging (recommended) | Preview deployment | Staging API | Atlas staging DB | Stripe test mode, separate storage bucket |
| Production | Production domain | Production API domain | Atlas prod cluster | Stripe live mode, prod bucket/keys |

**Configuration:** Environment variables only. No secrets in repo. Separate `.env` files per app; `.env.example` committed.

## 5. Cross-cutting concerns

### Error handling
- API returns consistent JSON error shape: `{ success: false, message, code, errors? }`.
- Central error middleware maps known errors (validation, auth, forbidden, not found, conflict) to HTTP status codes.
- Web displays user-friendly messages; never renders raw stack traces.

### Logging
- API logs request id, method, path, status, duration.
- Security/audit logs for: login failures, role changes, block/unblock, application decisions, product moderation, payment verification events, download access grants.

### Validation
- Validate at API boundary (body/query/params) before service logic.
- Mongoose schema validates persistence invariants as a second layer.

### Pagination / query conventions
- `page` (1-based), `limit` (capped), `sort`, `q` (search), resource-specific filters.
- Response includes `meta`: `{ page, limit, total, totalPages }`.

## 6. Current codebase observations (as of planning)

- `apps/web` exists as `web/` (Next.js 16.5.3 starter, Tailwind v4, no shadcn/ui, no Better Auth). Package name `web`.
- `apps/api` exists as `api/` (Express 5, TS, Mongoose, basic product module). Package name `express-typescript-backend` (should be normalized).
- No pnpm workspace root config, no root `package.json`, no `docs/`, no root `AGENTS.md`.
- `node_modules`, `dist`, and `package-lock.json` are present inside apps (npm artifacts). Migration to pnpm workspace is required.
- Product model scaffold aligns with planned fields but has `sellerId` commented out and uses ObjectId typing; it must be reconciled with the Better Auth string-user-id decision.
- No auth, no validation middleware, no error taxonomy, no tests.

**Decision:** Treat existing code as a scaffold to evolve, not discard. Normalize structure/naming during Phase 0 (foundation) while preserving useful starter code.

## 7. Confirmed vs assumptions

### Confirmed
- Separated Next.js + Express architecture, Better Auth on Express, client on Next.js.
- MongoDB/Mongoose, Stripe, ImgBB, private object storage, AI through backend.
- Server-side search/filter/sort/pagination.

### Assumptions
- A-1: Single Express process is sufficient for v1 (no queue/worker). Stripe webhooks are handled in the same API process.
- A-2: Zod for request validation.
- A-3: S3-compatible storage (AWS S3 / R2 / MinIO) behind a small storage interface.
- A-4: Next.js uses Node runtime (not edge) for pages that depend on API calls/cookies as needed.
- A-5: Web talks to API via absolute `NEXT_PUBLIC_API_URL`; auth uses same origin/cross-origin cookie config with credentials.

## 8. Unresolved questions

1. Single domain (reverse proxy) vs separate domains for web and API? (Affects cookie/CORS config.)
2. Do we need a background job queue for webhook retries / AI timeouts / image cleanup, or is synchronous handling enough for v1?
3. Which S3-compatible provider will be used in production?
4. Which AI provider/model and latency/cost budget?
5. Is CDN required for public ImgBB images only (already handled by ImgBB) or also for any static assets?

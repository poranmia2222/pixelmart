# 10 — Development Phases & Implementation Roadmap

## 1. Approach

- Build in vertical slices, but lay foundations first (auth, schema, error handling, security).
- Keep `main` deployable after each phase.
- Do not build UI for features whose API rules are not enforced.
- Prioritize business-rule correctness over cosmetic completeness.

## 2. Phase plan

### Phase 0 — Foundation & monorepo normalization
**Goal:** Make the repo match the target architecture and become safe to build on.

**Tasks:**
- Create root `pnpm-workspace.yaml`, root `package.json`, root `AGENTS.md`, `.gitignore` updates, `.env.example` files.
- Migrate to `apps/web` and `apps/api` structure (or confirm alternative) and rename API package to `@pixelmart/api`.
- Switch from npm lockfiles to pnpm lockfile; remove stale `dist/` artifacts from source control.
- Add base scripts: dev/build/lint/typecheck.
- Add API error handling foundation (`AppError`, `globalErrorHandler`, `notFound`, `asyncHandler`).
- Add config validation for env vars.
- Add health endpoint.
- Install/configure Tailwind/shadcn/ui baseline in web (if not already present).

**Exit criteria:** Both apps run locally with pnpm; clean structure; consistent scripts.

### Phase 1 — Authentication & user domain
**Goal:** Secure identity and role system.

**Tasks:**
- Configure Better Auth server on Express with MongoDB adapter.
- Mount `/api/auth/*`.
- Add `role`, `isBlocked`, `sellerProfile` additional fields/defaults.
- Configure Better Auth client in Next.js.
- Implement `requireAuth`, `requireNotBlocked`, `requireRole` middleware.
- Implement `/users/me` and admin user list/block/unblock endpoints.
- Add seed/bootstrap path for first admin.
- Build web sign-in/sign-up/account pages.

**Exit criteria:** Register creates buyer; login/session works; blocked user denied; admin can block/unblock.

### Phase 2 — Categories & product catalog (public)
**Goal:** Public browsable catalog foundation.

**Tasks:**
- Category model/routes/services (admin CRUD, public list).
- Rework product model/service for real business rules (`sellerId` string, status handling, no fileStorageKey exposure).
- Public product list/detail endpoints with server-side search/filter/sort/pagination.
- Web catalog pages (`/products`, `/products/[slug]`, category filter).
- Seed sample categories/products for dev.

**Exit criteria:** Approved products visible publicly; pending/rejected not visible; search/filter/sort/pagination works server-side.

### Phase 3 — Seller application workflow
**Goal:** Buyer-to-seller conversion.

**Tasks:**
- SellerApplication model/service/routes.
- Buyer apply endpoint + UI form/status page.
- Admin review queue endpoints + UI.
- Approve => role becomes seller + seller profile stored.
- Reject => reason stored.

**Exit criteria:** Full apply/review/approve/reject flow works with RBAC.

### Phase 4 — Seller product management & uploads
**Goal:** Sellers can submit digital products safely.

**Tasks:**
- ImgBB upload endpoint (server-side).
- Private storage abstraction and product-file upload endpoint.
- Seller create/edit/archive/resubmit product endpoints.
- Admin product moderation queue (approve/reject).
- Seller dashboard UI (product list/create/edit).
- Admin product moderation UI.

**Exit criteria:** Seller creates pending product with uploaded image/file; admin approves/rejects; public sees only approved.

### Phase 5 — Orders, Stripe payments, downloads
**Goal:** Secure purchase and entitlement flow.

**Tasks:**
- Order model/service/routes.
- Stripe checkout/payment intent creation.
- Stripe webhook endpoint with signature verification + idempotency.
- Commission/earning calculation (10/90).
- Order history pages (buyer/seller/admin).
- Secure download endpoint (signed URL / controlled stream).
- Post-checkout success/cancel pages.

**Exit criteria:** Verified paid order grants download; unpaid does not; commission/earnings recorded correctly.

### Phase 6 — Reviews
**Goal:** Trust signals from verified purchasers.

**Tasks:**
- Review model/service/routes.
- Create review with eligibility checks.
- Product review list and rating aggregate updates.
- Web review UI on product detail and account reviews page.

**Exit criteria:** Only verified purchaser can review once; seller cannot review own product; aggregates update.

### Phase 7 — AI recommendations
**Goal:** Useful discovery with safe backend integration.

**Tasks:**
- AI provider client/config.
- Recommendation service (context build, provider call, map to approved products).
- Rule-based fallback (same category/tags/popular).
- Web UI section on product detail/home.

**Exit criteria:** Backend returns recommendations; no AI key on client; graceful fallback works.

### Phase 8 — Hardening, QA, deployment
**Goal:** Production readiness.

**Tasks:**
- Security hardening (rate limits, helmet, audit logs, CORS tightening).
- Test coverage for critical flows.
- Performance pass (indexes, N+1 checks, pagination caps).
- CI/CD pipeline.
- Production env/secrets setup.
- Monitoring/logging.

**Exit criteria:** Critical tests pass; deployment checklist complete.

## 3. Suggested implementation order (dependency graph)

```text
Phase 0 -> Phase 1 -> Phase 2 -> Phase 3 -> Phase 4 -> Phase 5 -> Phase 6
                                   \-> Phase 7 (after catalog exists)
All -> Phase 8
```

## 4. Milestone deliverables

| Milestone | Deliverable |
|---|---|
| M1 | Workspace + auth + RBAC |
| M2 | Catalog + seller applications + product moderation |
| M3 | Payments + secure downloads |
| M4 | Reviews + AI recommendations + production hardening |

## 5. Confirmed vs assumptions

### Confirmed
- The 12 planning areas must be ready before implementation.
- Core business rules and stack are fixed.

### Assumptions
- A-1: 1-2 developers can deliver in phased sprints; no fixed calendar is provided.
- A-2: Stripe test mode and a dev MongoDB/Atlas cluster are available early.
- A-3: Private object storage provider is selected before Phase 4.

## 6. Unresolved questions

1. Is there a deadline or demo date for MVP?
2. Which features are mandatory for the assignment/demo vs stretch goals?
3. Is Stripe Connect/payouts required, or only platform-side commission tracking?
4. Do we need production deployment as part of the deliverable?

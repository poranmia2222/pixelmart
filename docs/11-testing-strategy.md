# 11 — Testing Strategy

## 1. Goals

- Verify critical business rules and security controls.
- Catch regressions in auth, payments, product visibility, and download access.
- Keep tests fast and deterministic for local/CI runs.

## 2. Test pyramid

| Level | Scope | Tooling (recommended) | Priority |
|---|---|---|---|
| Unit | Pure logic (commission calc, slug, pagination parsing, validators) | Vitest | High |
| Integration (API) | Route + middleware + service + DB | Vitest + Supertest + MongoDB Memory Server (or test DB) | Highest |
| Component (web) | Forms and key UI states | Vitest + React Testing Library | Medium |
| E2E | Critical user journeys | Playwright | High for key flows |
| Manual/security | Exploratory, abuse cases, Stripe webhook flow | Checklist + Stripe CLI | High before release |

**Decision:** Prioritize API integration tests over broad unit tests.
- **Rationale:** PixelMart risk is mostly business-rule enforcement across layers (authz, DB, status transitions).

## 3. What to test (by area)

### 3.1 Auth & authorization
- Registration defaults role to `buyer`.
- Client cannot set role/admin/blocked fields.
- Unauthenticated protected endpoint => 401.
- Wrong role => 403.
- Blocked user => 403/blocked response for authenticated actions.
- Seller/admin routes reject buyer.

### 3.2 Seller applications
- Buyer can create application.
- Duplicate pending application rejected.
- Admin approve promotes user to seller.
- Admin reject stores reason.
- Non-admin cannot approve/reject.

### 3.3 Categories
- Admin can create/update/disable.
- Public sees only active categories.
- Slug uniqueness enforced.

### 3.4 Products
- Seller create forces `pending` (ignores client status).
- Public list returns only `approved` products.
- Public detail does not expose `fileStorageKey`.
- Search/filter/sort/pagination are server-side and bounded.
- Seller can edit own product only.
- Admin approve/reject works; reject requires reason.

### 3.5 Orders/payments
- Checkout computes amount from product server-side.
- Commission/earnings: 10%/90% (including rounding cases).
- Webhook signature verification required.
- Webhook is idempotent (same event processed once).
- Order becomes paid only after verified webhook.
- Unpaid order cannot download.

### 3.6 Downloads
- Verified purchaser gets download URL/stream.
- Non-purchaser denied.
- Blocked user denied.
- Signed URL is short-lived (config/behavior).
- No endpoint leaks storage key.

### 3.7 Reviews
- Verified purchaser can create review.
- Non-purchaser cannot.
- Duplicate review by same buyer/product rejected.
- Seller cannot review own product.
- Product `averageRating`/`reviewCount` updates correctly.

### 3.8 AI recommendations
- Backend endpoint returns mapped approved products.
- Provider failure falls back gracefully.
- No secret exposed to client.

## 4. Suggested test structure

```text
apps/api/tests/
  unit/
  integration/
    auth.test.ts
    users.test.ts
    categories.test.ts
    products.test.ts
    seller-applications.test.ts
    orders.test.ts
    reviews.test.ts
  fixtures/

apps/web/src/
  __tests__/ or *.test.tsx (component tests)

e2e/
  auth.spec.ts
  catalog.spec.ts
  seller-flow.spec.ts
  purchase-flow.spec.ts
```

## 5. Test data & environments

- Use isolated test DB (MongoDB Memory Server for integration where feasible, or dedicated test Atlas DB).
- Seed helpers for users/roles/categories/products/orders.
- Mock external services in integration tests:
  - Stripe: mock SDK + signed webhook payload fixtures.
  - ImgBB: mock HTTP.
  - Storage: mock S3 client/local adapter.
  - AI: mock provider response/timeouts.
- Use Stripe CLI only for manual/staging webhook verification.

## 6. CI checks (minimum)

On pull request / push:
1. `pnpm install --frozen-lockfile`
2. `pnpm typecheck`
3. `pnpm lint`
4. `pnpm test` (unit + integration)
5. `pnpm build`

Optional nightly/manual: Playwright E2E.

## 7. Manual QA checklist (pre-release)

- Register/sign in/sign out.
- Buyer blocked by admin cannot perform protected action.
- Buyer applies as seller; admin approves; role updates.
- Seller creates product; product pending; admin approves; product appears publicly.
- Public catalog search/filter/sort/pagination works.
- Stripe test purchase succeeds; order paid; download works.
- Webhook replay does not duplicate order/entitlement.
- Review eligibility enforced.
- No storage key visible in network responses.

## 8. Confirmed vs assumptions

### Confirmed
- Core business rules must be enforced (listed in requirements).

### Assumptions
- A-1: Vitest is preferred for TS projects; Jest is acceptable alternative.
- A-2: Playwright used for E2E.
- A-3: MongoDB Memory Server works for the dev environment; if not, use a local MongoDB test container.

## 9. Unresolved questions

1. Is there a required coverage percentage?
2. Should E2E run in CI or only locally before release?
3. Do we need load testing for catalog/search endpoints?
4. Is Stripe sandbox access available to all contributors?

# 08 — Backend Module Planning

## 1. Backend architecture

- **Runtime:** Node.js + Express 5 + TypeScript (ESM).
- **Pattern:** Modular, feature-based structure. Each domain module owns route/controller/service/model/validation/types.
- **Rule:** Controllers are thin (HTTP mapping). Services own business rules. Models own persistence schema.

### Request lifecycle
```text
Request
  -> global middleware (cors, json, cookies as needed)
  -> /api/auth/* Better Auth handler OR /api/v1/* router
  -> route-level middleware (requireAuth, requireRole, requireNotBlocked, validateRequest)
  -> controller (parse input, call service, send response)
  -> service (business rules, DB, integrations)
  -> model/repository (Mongoose / Better Auth user access)
  -> global error handler
```

## 2. Standard module layout

```text
modules/<feature>/
  <feature>.route.ts       # express router
  <feature>.controller.ts  # request/response handlers
  <feature>.service.ts     # business logic
  <feature>.model.ts       # mongoose schema/model (if business collection)
  <feature>.schema.ts      # zod request schemas (body/query/params)
  <feature>.types.ts       # interfaces/types
```

Not every module needs a model (e.g., recommendations, uploads orchestration).

## 3. Core/config modules

### `config/env.ts`
- Loads and validates required environment variables.
- Fails fast on missing critical config in production.
- **Current:** exists; needs expansion (Stripe, ImgBB, storage, AI, auth, web origin).

### `config/db.ts`
- Mongoose connection.
- **Current:** exists.

### `config/auth.ts`
- Better Auth server instance configuration.
- MongoDB adapter, base path, trusted origins, email/password config, additional user fields (`role`, `isBlocked`, `sellerProfile`), session settings.

### `config/stripe.ts`, `config/storage.ts`, `config/imgbb.ts`, `config/ai.ts`
- Initialize SDK/clients with env config.

## 4. Middleware plan

| Middleware | Purpose |
|---|---|
| `requireAuth` | Resolve Better Auth session; attach `req.auth`/`req.user`. 401 if absent. |
| `requireNotBlocked` | Reject blocked users for protected actions. 403. |
| `requireRole(...roles)` | Role guard. 403. |
| `validateRequest(schema)` | Validate params/query/body with Zod; return 400 with structured errors. |
| `globalErrorHandler` | Normalize errors to standard response. **Current:** exists but minimal. |
| `notFound` | 404 for unknown routes. |
| `requestLogger` (optional) | Request id + timing logs. |
| `upload` (multer) | File upload parsing/limits for image/product-file endpoints. |
| `rawBody` (Stripe webhook) | Preserve raw body for Stripe signature verification on webhook route only. |

## 5. Feature modules

### 5.1 Auth module
- **Responsibility:** Mount Better Auth handler; expose auth-related helpers.
- **Files:** `auth.route.ts` / `auth.mount.ts`.
- **Notes:** No custom login/signup logic unless required by Better Auth integration.

### 5.2 Users module
- **Collection:** Better Auth `user` (canonical). No duplicate collection.
- **Responsibility:** Current-user profile, admin user listing, block/unblock.
- **Key rules:** Cannot change own/others' role via generic endpoint; cannot block/unblock self (policy).

### 5.3 Categories module
- **Collection:** `categories`.
- **Responsibility:** CRUD (admin) + public active list.
- **Rules:** slug uniqueness, soft-disable when in use.

### 5.4 Products module
- **Collection:** `products`.
- **Responsibility:** Seller product CRUD, admin moderation, public catalog/detail.
- **Key rules:** force pending on create; seller ownership checks; approved-only public queries; never expose `fileStorageKey`; server-side search/filter/sort/pagination.
- **Implemented:** seller/admin/public routers, seller-owned updates, soft archive, submit-for-review, admin approve/reject/archive, status filters, and duplicate-slug protection.
- **State policy:** create -> pending; pending -> approved/rejected; rejected/archived -> pending via resubmit; editing an approved product returns it to pending; approved/rejected cannot be re-reviewed until resubmitted.

### 5.5 Seller applications module
- **Collection:** `sellerApplications`.
- **Responsibility:** Buyer apply, admin review/approve/reject.
- **Rules:** one pending application max; role transition on approval; record reviewer/reason.
- **Reapply policy:** rejected buyers may submit a new application. Only pending applications are unique per buyer, and every `storeSlug` remains globally reserved, so a reapplication must use a different store name.
- **Consistency:** approval atomically claims a pending application before updating the Better Auth user role; if the role update fails outside a transaction, the application is rolled back to `pending`.

### 5.6 Orders module
- **Collections:** `orders`, `stripeWebhookEvents`.
- **Responsibility:** Checkout initiation, Stripe webhook processing, order queries, download entitlement.
- **Implemented rules:** server-side amount calculation from approved products, strict checkout body, 10%/90% `platformFee`/`sellerEarning` integer split, owner-only order and session lookups, seller-isolated orders/earnings, admin order oversight, Stripe amount/currency/identity verification, guarded status transitions (including partial vs full refunds and `totalSales` increment/decrement guards), concurrency-safe idempotent webhook event claims, async payment events, and paid/partially-refunded buyer-bound signed download grants.
- **Stripe boundary:** `lib/stripe.ts` owns SDK client creation, Checkout Session creation (with `idempotencyKey`), and static `Stripe.webhooks.constructEvent()` signature verification; order business rules remain in `modules/orders/order.service.ts`.
- **Not implemented:** commission payouts (Stripe Connect), live S3/R2 storage driver for file bytes (`503 STORAGE_NOT_CONFIGURED`).

### 5.7 Reviews module
- **Collection:** `reviews`.
- **Responsibility:** Create review, list product reviews, list my reviews.
- **Rules:** verified purchaser, one per buyer/product, seller cannot review own product, update product rating aggregates.

### 5.8 Recommendations module
- **Collection/model:** none (reads products).
- **Responsibility:** Build AI recommendation request, call provider, map to approved products, fallback.
- **Rules:** no secrets to client; timeout/fallback; sanitize inputs.

### 5.9 Uploads module
- **Responsibility:** Image upload to ImgBB; product file upload to private storage.
- **Rules:** auth required; file type/size validation; return safe metadata; never expose storage key publicly.

## 6. Shared lib/services

| Lib | Purpose |
|---|---|
| `lib/errors/AppError.ts` | Typed operational errors (status, code, message, details). |
| `lib/response.ts` | `sendSuccess`, pagination helper. |
| `lib/pagination.ts` | Parse/validate page/limit/sort safely. |
| `lib/slug.ts` | Slug generation/normalization. |
| `lib/storage.ts` | S3-compatible interface: `upload`, `getSignedDownloadUrl`, `delete`. |
| `lib/imgbb.ts` | Upload image, return URL + delete metadata if needed. |
| `lib/stripe.ts` | Stripe client, checkout/payment intent creation, webhook verification. |
| `lib/ai.ts` | AI provider client with timeout and safe prompt construction. |

## 7. Service-layer rules (selected)

### Product service
- `createProduct`: inject sellerId from session; force status pending; validate category exists/active; validate price/discount; generate unique slug.
- `listPublicProducts`: whitelist filters/sort; always `status=approved`; exclude `fileStorageKey`.
- `approveProduct`: admin only; set status approved, publishedAt.
- `rejectProduct`: admin only; require reason.

### Order service
- `createCheckout`: verify product approved and not seller's own product; compute amount from `discountPrice ?? price`; create pending order; create Stripe Checkout Session; store session/payment intent IDs.
- `handleStripeWebhook`: verify raw-body signature; claim event ID idempotently; locate order by session/payment intent/metadata; guard transitions so fulfillment and `totalSales` increment happen once.
- `getDownloadGrant`: verify paid order owned by buyer; issue short-lived HMAC-signed API URL without exposing storage keys.
- `getDownloadFile`: verify token, ownership, and paid status before resolving the private object URL.

### Review service
- `createReview`: verify paid order for product+buyer; verify not seller; enforce unique (productId,buyerId); create review; recompute product averageRating/reviewCount.

## 8. API response & error taxonomy

| HTTP | Code | Use |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Bad input |
| 401 | `UNAUTHORIZED` | No/invalid session |
| 403 | `FORBIDDEN` / `BLOCKED` | Role/ownership/blocked |
| 404 | `NOT_FOUND` | Missing resource |
| 409 | `CONFLICT` | Duplicate slug/review/pending application |
| 422 | `UNPROCESSABLE` | Valid syntax but business rule violation |
| 500 | `INTERNAL_ERROR` | Unexpected |
| 502/503 | `UPSTREAM_ERROR` | Stripe/ImgBB/storage/AI failure (sanitized) |

## 9. Current scaffold to refactor

- Rename `middlewares/globalErrorHander.ts` -> `globalErrorHandler.ts`.
- Replace ad-hoc `Error` throws with `AppError`.
- Add `asyncHandler` or consistent try/catch pattern (current controllers mix patterns).
- Move `app.get('/')` health route to route module.
- Add request validation schemas.
- Make product service query safe (pagination, filters, approved-only public).
- Remove `dist/` and `node_modules/` from source control if tracked (ensure gitignore).

## 10. Confirmed vs assumptions

### Confirmed
- Express + TS + Mongoose modular backend.
- Better Auth on backend.
- Server-side verification and business rule enforcement.

### Assumptions
- A-1: Zod for validation.
- A-2: `multer` for multipart uploads.
- A-3: No background queue in v1; webhook and AI calls handled in-request with timeouts.
- A-4: MongoDB transactions used where deployment supports them (replica set/Atlas).

## 11. Unresolved questions

1. Use Zod, Joi, or express-validator? (Recommendation: Zod.)
2. Use `multer` memory storage or temp disk for uploads?
3. Do we need a repository layer between service and model, or is service+model enough? (Recommendation: service+model is enough for v1.)
4. Should we adopt an `asyncHandler` utility to reduce try/catch boilerplate?

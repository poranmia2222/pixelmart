# 06 — API Endpoint Planning

## 1. Conventions

- **Base URL:** `/api/v1`
- **Auth endpoints (Better Auth):** `/api/auth/*` (mounted separately)
- **Format:** JSON request/response (except webhook raw body and file upload multipart).
- **Auth:** cookie-based Better Auth session. Protected endpoints require valid session.
- **Authorization:** role/ownership/block checks per endpoint.

### Standard success response
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```
`meta` only for paginated lists.

### Standard error response
```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [{ "path": "field", "message": "..." }]
}
```

### Pagination/query (public product list)
- `page` (default 1), `limit` (default 20, max 50)
- `q` (search text)
- `category` (slug or id)
- `minPrice`, `maxPrice`
- `tags` (comma-separated)
- `sort` (`newest|oldest|price_asc|price_desc|popular|rating`)
- Server-side only.

## 2. Auth (Better Auth mounted)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| * | `/api/auth/*` | Better Auth | Sign up, sign in, sign out, session, etc. (handled by Better Auth). |

**Note:** Do not re-implement these in custom controllers. Configure Better Auth to default role=`buyer` and expose required session/user fields.

## 3. Users / profile

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/users/me` | Auth | Get current user profile (session user + business fields). |
| PATCH | `/api/v1/users/me` | Auth + not blocked | Update own profile (name, image, basic fields). No role/isBlocked. |
| GET | `/api/v1/users` | Admin | List users (paginated, filters: role, isBlocked, q). |
| GET | `/api/v1/users/:id` | Admin | Get user detail. |
| PATCH | `/api/v1/users/:id/block` | Admin | Block user. |
| PATCH | `/api/v1/users/:id/unblock` | Admin | Unblock user. |

**Decisions:** Profile updates go through API (which may call Better Auth APIs) to keep validation consistent. Role changes are not exposed as generic endpoint (only via seller-application approval / controlled admin bootstrap).

## 4. Categories

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/categories` | Public | List active categories (public). Supports `includeInactive=true` for admin. |
| GET | `/api/v1/categories/:slug` | Public | Get category by slug. |
| POST | `/api/v1/categories` | Admin | Create category. |
| PATCH | `/api/v1/categories/:id` | Admin | Update category. |
| DELETE | `/api/v1/categories/:id` | Admin | Soft-disable/delete (policy-based; prefer disable). |

## 5. Products

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/products` | Public | List approved products with `q`, `category`, `minPrice`, `maxPrice`, `tags`, `sort`, `page`, `limit`. |
| GET | `/api/v1/products/slug/:slug` | Public | Get approved product detail by slug. |
| GET | `/api/v1/products/:id` | Public/owner/admin | Approved products are public; owner/admin may read any status. |
| POST | `/api/v1/products` | Seller | Create product; server sets sellerId, slug, and `pending` status. |
| PATCH | `/api/v1/products/:id` | Seller owner | Update own product; editing an approved product returns it to `pending`. |
| PATCH | `/api/v1/products/:id/submit` | Seller owner | Move rejected/archived product back to `pending`. |
| PATCH | `/api/v1/products/:id/archive` | Seller owner | Soft-archive own product. |
| DELETE | `/api/v1/products/:id` | Seller owner | Alias for soft-archive; no hard delete while orders/reviews are planned. |
| GET | `/api/v1/seller/products` | Seller | List own products (all statuses, paginated). |
| GET | `/api/v1/seller/products/:id` | Seller | Get own product detail in any status. |
| GET | `/api/v1/admin/products` | Admin | List all products with status/filter/sort/pagination. |
| GET | `/api/v1/admin/products/pending` | Admin | Pending moderation queue. |
| GET | `/api/v1/admin/products/:id` | Admin | Get any product detail. |
| PATCH | `/api/v1/admin/products/:id/approve` | Admin | Pending -> approved. |
| PATCH | `/api/v1/admin/products/:id/reject` | Admin | Pending -> rejected; reason required. |
| PATCH | `/api/v1/admin/products/:id/archive` | Admin | Archive any non-archived product. |

**Decisions (implemented):**
- Public list/detail endpoints always filter `status=approved` server-side.
- `fileStorageKey` is never selected or returned in any product API response.
- Seller identity comes from the Better Auth session; `userId`, `sellerId`, `role`, `status`, counters, and review metadata are never accepted from request bodies.
- Slugs are generated server-side from product names and are unique.
- Prices are integer minor units (cents).
- File uploads remain a separate concern; product endpoints accept server-managed upload references.
- `GET /api/v1/products/:id/recommendations` is not implemented in Phase 5.

## 6. Uploads

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/uploads/images` | Seller/Admin (as needed) | Upload image to ImgBB; returns public URL. |
| POST | `/api/v1/uploads/product-file` | Seller | Upload digital product file to private storage; returns server-managed file metadata/key reference token (not raw public key exposure pattern). |

**Decision:** Upload endpoints are server-mediated.
- **Rationale:** ImgBB/storage credentials stay on API; validates file type/size; prevents client from choosing arbitrary storage keys.
- **Assumption:** For v1, file is uploaded through API to storage. For large files, switch to presigned direct upload later.

**Response for product-file upload (example):**
```json
{ "success": true, "data": { "fileAssetId": "...", "fileName": "...", "fileType": "...", "fileSize": 123 } }
```
The API stores the real storage key internally (or in a short-lived upload record). Product creation references the asset/token; service resolves to storage key server-side.

## 7. Seller applications

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/seller-applications` | Buyer | Submit seller application. |
| GET | `/api/v1/seller-applications/me` | Auth | Get current user's latest/application history. |
| GET | `/api/v1/admin/seller-applications` | Admin | List applications (filter by status). |
| GET | `/api/v1/admin/seller-applications/:id` | Admin | Get application detail. |
| PATCH | `/api/v1/admin/seller-applications/:id/approve` | Admin | Approve application; promote user to seller. |
| PATCH | `/api/v1/admin/seller-applications/:id/reject` | Admin | Reject application with reason. |

## 8. Orders & payments

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/orders/checkout` | Auth, not blocked | Create a pending order and Stripe Checkout Session for one approved product. |
| POST | `/api/v1/orders/webhook/stripe` | Stripe signature only | Verify raw webhook body; mark order paid/failed/refunded idempotently. |
| GET | `/api/v1/orders/me` | Auth, not blocked | List the current buyer's orders; filter by `paymentStatus`/`status`, paginate/sort. |
| GET | `/api/v1/orders/session/:sessionId` | Auth, not blocked | Buyer-owned order & payment status lookup by Stripe Checkout Session ID. |
| GET | `/api/v1/orders/:id` | Auth, not blocked | Buyer-owned order detail. Other users receive 404. |
| GET | `/api/v1/orders/:id/status` | Auth, not blocked | Buyer-owned payment/order status only. |
| GET | `/api/v1/orders/:id/download` | Auth, paid/partially_refunded owner | Return a short-lived signed API download grant for the purchased product. |
| GET | `/api/v1/orders/:id/download/file` | Auth, paid/partially_refunded owner + valid token | Resolve the private download URL once storage is configured (currently returns `503 STORAGE_NOT_CONFIGURED`). |
| GET | `/api/v1/seller/orders` | Seller | List orders belonging to the authenticated seller; filter by `paymentStatus`, `status`, `productId`, `q`, paginate/sort. |
| GET | `/api/v1/seller/earnings` | Seller | Earnings summary scoped to the authenticated seller, separating paid, partially refunded, refunded, pending, and failed orders. |
| GET | `/api/v1/admin/orders` | Admin | List all orders with `paymentStatus`, `status`, `buyerId`, `sellerId`, `productId`, `q`, paginate/sort. |
| GET | `/api/v1/admin/orders/:id` | Admin | Get any order detail including Stripe reconciliation IDs. |

**Implemented decisions:**
- Checkout body accepts only `productId`; frontend-supplied prices/totals are rejected by strict validation.
- Prices are read from the approved product record; `discountPrice ?? price` is charged in integer minor units.
- Orders persist `platformFee` (10%, rounded half-up) and `sellerEarning` (90%) with `platformFee + sellerEarning === totalAmount`.
- Stripe metadata includes `orderId`, `orderNumber`, `buyerId`, and `productId`; the same metadata is attached to the PaymentIntent.
- Stripe Checkout Session creation uses `idempotencyKey` (`checkout:<orderId>`); if persisting the session ID fails after Stripe creates a session, the order is preserved instead of deleted.
- Success/cancel URLs come from `STRIPE_SUCCESS_URL` / `STRIPE_CANCEL_URL`; `{CHECKOUT_SESSION_ID}` is appended when absent.
- Webhook routes are mounted before `express.json()` so `req.body` remains a raw Buffer for signature verification via static `Stripe.webhooks.constructEvent()`.
- Processed or actively processing Stripe event IDs are claimed atomically; duplicate/concurrent events return `{ duplicate: true }` without reapplying effects. Failed events and stale leases can be retried safely.
- `checkout.session.completed` and `checkout.session.async_payment_succeeded` verify `amount_total`, `currency`, `client_reference_id`, `metadata.orderId`, and `metadata.buyerId` before marking an order paid.
- Order status transitions are guarded so refunded/partially refunded orders never revert to `paid` and `totalSales` is incremented once on payment and decremented once (floored at 0) on full refund.
- `charge.refunded` distinguishes full refunds (`paymentStatus: "refunded"`, `orderStatus: "refunded"`, decrements `totalSales` once) from partial refunds (`paymentStatus: "partially_refunded"`, tracks `refundedAmount`, keeps `orderStatus: "completed"`, does not decrement `totalSales`).
- `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `payment_intent.payment_failed`, and `charge.refunded` are handled.
- Download grants are HMAC-signed (preferring `DOWNLOAD_TOKEN_SECRET`, falling back to `BETTER_AUTH_SECRET`), short-lived, bound to `orderId`, `buyerId`, `productId`, and `expires`, and require a `paid` or `partially_refunded` order. Actual file delivery awaits a private storage driver (`503 STORAGE_NOT_CONFIGURED`).

## 9. Reviews

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/products/:productId/reviews` | Public | List visible reviews for a product (paginated). |
| POST | `/api/v1/products/:productId/reviews` | Auth + verified purchaser | Create review (one per buyer per product). |
| GET | `/api/v1/reviews/me` | Auth | List my reviews. |
| PATCH | `/api/v1/admin/reviews/:id/visibility` | Admin | Hide/unhide abusive review (assumption). |

**Decisions:**
- No public delete/edit in v1 unless confirmed.
- Review creation validates: paid order exists, buyer is not seller, no existing review.

## 10. Recommendations (AI)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/recommendations` | Public (or Auth) | Get recommendations. Query: `productId?`, `category?`, `limit?`. |
| GET | `/api/v1/products/:id/recommendations` | Public | Related products for a specific product (alias). |

**Decision:** Backend builds prompt/context from catalog data, calls AI provider, validates/maps returned IDs to approved products, falls back to rule-based recommendations (same category/tags/popular).

## 11. Admin dashboard aggregates (optional but useful)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/admin/stats` | Admin | Counts: users, pending applications, pending products, orders, revenue (simple). |

## 12. Health

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/health` | Public | API health (and optionally DB check in non-public detail). |

## 13. Confirmed vs assumptions

### Confirmed
- Server-side search/filter/sort/pagination for products.
- AI recommendations requested through backend.
- Stripe verification on backend.
- Private file keys never exposed.

### Assumptions
- A-1: Checkout uses Stripe Checkout Sessions or PaymentIntents (implementation choice). Checkout Sessions are simpler for v1.
- A-2: Upload endpoints are API-mediated (not direct-to-ImgBB/S3 from browser).
- A-3: No cart/multi-item order in v1; one product per checkout (simplifies digital entitlement). 
- A-4: Review edit/delete by buyer is not offered in v1.

## 14. Unresolved questions

1. Single-product checkout only, or cart with multiple digital products?
2. Use Stripe Checkout Session (hosted) or embedded Payment Element?
3. Should download endpoint return signed URL JSON or stream bytes through API?
4. Do we need invoice/receipt PDF generation?
5. Should admin have a refund action endpoint that calls Stripe, or only reflect Stripe dashboard refunds via webhook?
6. Rate limits per endpoint group (auth, checkout, AI, uploads)?

# 04 — Database Relationship Design

## 1. Overview

- **Database:** MongoDB (single database).
- **ODM:** Mongoose for business collections. Better Auth MongoDB adapter for auth-managed collections.
- **ID strategy (confirmed):**
  - Better Auth user IDs are **strings** (Better Auth-managed).
  - Mongoose-owned business documents (`categories`, `products`, `sellerApplications`, `orders`, `reviews`) use MongoDB **ObjectId** as `_id`.
  - Any reference to a user stores the **string** Better Auth user ID (not ObjectId).

## 2. Collection map

| Collection | Owner | Purpose |
|---|---|---|
| `user` (Better Auth) / "users" domain | Better Auth (+ extended fields) | Canonical user identity + PixelMart profile/role fields |
| `session` | Better Auth | Active sessions |
| `account` | Better Auth | Auth provider accounts (credentials, OAuth later) |
| `verification` | Better Auth | Verification/reset tokens |
| `categories` | Mongoose (business) | Product categories |
| `products` | Mongoose (business) | Digital product listings |
| `sellerApplications` | Mongoose (business) | Buyer-to-seller applications |
| `orders` | Mongoose (business) | Purchase orders / entitlements |
| `stripeWebhookEvents` | Mongoose (business) | Idempotency ledger for processed Stripe events |
| `reviews` | Mongoose (business) | Product reviews |

> **Naming note:** The business requirement names the collection "users". Better Auth's MongoDB adapter defaults to `user` (singular). **Decision:** keep Better Auth's default collection name (`user`) to avoid adapter friction, and treat it as the canonical "users" collection in documentation/domain language. If the team prefers `users`, configure the adapter mapping consistently — but do not create a second collection.

## 3. Entity relationship summary

```text
user (1) ----< (many) sellerApplications   [applicantUserId]
user (1) ----< (many) products              [sellerId]
user (1) ----< (many) orders (as buyer)     [buyerId]
user (1) ----< (many) orders (as seller)    [sellerId]
user (1) ----< (many) reviews               [buyerId]

category (1) ----< (many) products          [categoryId]
product  (1) ----< (many) orders            [productId]
product  (1) ----< (many) reviews           [productId]
order    (1) ----0..1 (one) review          [orderId optional / uniqueness by productId+buyerId]
```

Notes:
- Relationships are by reference (IDs), not embedded documents, except small snapshots in orders.
- `orders` store product/seller snapshots needed for historical integrity.

## 4. Schemas (planned)

### 4.1 `user` (Better Auth-managed, extended)

Better Auth owns core auth fields. PixelMart extends with additional fields.

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Better Auth user ID (primary identifier for app references). |
| `name` | string | yes | Display name. |
| `email` | string | yes | Unique, managed by Better Auth. |
| `emailVerified` | boolean | yes | Better Auth. |
| `image` | string | no | Avatar URL (can use ImgBB URL). |
| `role` | string enum | yes | `"buyer" \| "seller" \| "admin"`. Default `"buyer"`. **Not user-settable.** |
| `isBlocked` | boolean | yes | Default `false`. Admin-controlled. |
| `sellerProfile` | object | no | Present/meaningful for sellers. `{ storeName, bio, website?, socialLinks? }` |
| `createdAt` | date | yes | Better Auth. |
| `updatedAt` | date | yes | Better Auth. |

**Indexes:** `email` unique (Better Auth); `role`; `isBlocked`.

**Decision:** Extend Better Auth user with `additionalFields` for `role`, `isBlocked`, `sellerProfile`. This avoids a duplicate user record.
- **Rationale:** Single canonical user record; role/block checks need to be fast and session-adjacent.
- **Assumption:** Better Auth additional fields are sufficient for these flat/limited nested fields. If seller profile grows complex, move to a separate `sellerProfiles` collection keyed by `userId` (still no duplicate user record).

### 4.2 `session` / `account` / `verification` (Better Auth-managed)

Use Better Auth defaults. Do not model as Mongoose business models. No custom business logic except configuration.

### 4.3 `categories`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | yes | Mongoose default. |
| `name` | string | yes | Trimmed, unique (case-insensitive policy). |
| `slug` | string | yes | Unique, lowercase, URL-safe. |
| `description` | string | no | |
| `icon` | string | no | Optional icon name/URL. |
| `isActive` | boolean | yes | Default `true`. |
| `createdBy` | string | yes | Admin user ID (string). |
| `createdAt` | date | yes | timestamps. |
| `updatedAt` | date | yes | timestamps. |

**Indexes:** `slug` unique; `isActive`; `name`.

### 4.4 `products`

Aligned with existing scaffold; reconciled with auth/ownership rules.

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | yes | |
| `sellerId` | string | yes | Better Auth user ID. **String, not ObjectId.** Indexed. |
| `categoryId` | ObjectId | yes | Ref `Category`. Indexed. |
| `name` | string | yes | Trimmed. |
| `slug` | string | yes | Unique, lowercase. |
| `shortDescription` | string | yes | |
| `description` | string | yes | |
| `thumbnail` | string | yes | Public ImgBB URL. |
| `previewImages` | string[] | no | Public ImgBB URLs. Default `[]`. |
| `fileStorageKey` | string | yes | Private storage key. `select: false`. Never returned publicly. |
| `fileOriginalName` | string | yes | For download filename. |
| `fileType` | string | yes | MIME/type label. |
| `fileSize` | number | yes | Bytes. |
| `price` | number | yes | **Minor units (cents, integer)** recommended. >= 0. |
| `discountPrice` | number | no | Minor units; must be < price when present. |
| `tags` | string[] | no | Default `[]`. |
| `status` | enum | yes | `"pending" \| "approved" \| "rejected" \| "archived"`. Default `"pending"`. |
| `rejectionReason` | string | no | Required when rejected (service-level rule). |
| `totalSales` | number | yes | Default 0. Denormalized counter. |
| `averageRating` | number | yes | Default 0, 0..5. Denormalized. |
| `reviewCount` | number | yes | Default 0. Denormalized (supports display). |
| `publishedAt` | date | no | Set on first approval. |
| `createdAt` / `updatedAt` | date | yes | timestamps. |

**Indexes:**
- `{ slug: 1 }` unique.
- `{ status: 1, createdAt: -1 }` (public listing).
- `{ status: 1, totalSales: -1 }` (popular sort).
- `{ status: 1, averageRating: -1 }` (rating sort).
- `{ status: 1, price: 1 }` (price sort/filter).
- `{ categoryId: 1, status: 1 }`.
- `{ sellerId: 1, createdAt: -1 }` (seller dashboard).
- Text index `{ name: "text", description: "text", tags: "text" }` (search) — or Atlas Search later; text index is simple v1.

**State machine:**
```text
(created) -> pending
pending   -> approved | rejected
approved  -> archived
rejected  -> pending   (resubmission, if allowed by policy)
archived  -> pending   (relist, if allowed by policy; requires re-approval recommended)
```

### 4.5 `sellerApplications`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | yes | |
| `applicantUserId` | string | yes | Better Auth user ID. Indexed. |
| `storeName` | string | yes | |
| `storeSlug` | string | no/yes | URL-friendly; unique among sellers if used. |
| `bio` | string | yes | Seller description. |
| `website` | string | no | |
| `supportEmail` | string | no | |
| `status` | enum | yes | `"pending" \| "approved" \| "rejected"`. Default `"pending"`. |
| `adminNote` / `rejectionReason` | string | no | |
| `reviewedBy` | string | no | Admin user ID. |
| `reviewedAt` | date | no | |
| `createdAt` / `updatedAt` | date | yes | |

**Indexes:** `{ applicantUserId: 1, status: 1 }`; partial/compound unique for one pending application per user (`applicantUserId` + `status: "pending"`) enforced in service logic (and optionally partial unique index).

### 4.6 `orders`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | yes | |
| `orderNumber` | string | yes | Human-friendly unique ID. |
| `buyerId` | string | yes | Indexed. |
| `sellerId` | string | yes | Indexed. Denormalized from the purchased product. |
| `items` | array | yes | Exactly one item in v1: `{ productId, productName, productSlug, thumbnail?, price, quantity: 1 }`. |
| `subtotal` | number | yes | Integer minor units. |
| `totalAmount` | number | yes | Integer minor units charged by Stripe. |
| `platformFee` | number | yes | Integer minor units (10% platform commission, rounded half-up). |
| `sellerEarning` | number | yes | Integer minor units (`totalAmount - platformFee`, 90% seller share). |
| `refundedAmount` | number | yes | Cumulative refunded amount in integer minor units (default `0`). |
| `currency` | string | yes | e.g., `usd`. |
| `paymentStatus` | enum | yes | `pending \| paid \| partially_refunded \| failed \| refunded`. |
| `orderStatus` | enum | yes | `pending \| completed \| cancelled \| refunded`. |
| `stripeCheckoutSessionId` | string | no | Unique sparse index. |
| `stripePaymentIntentId` | string | no | Unique sparse index. |
| `stripeChargeId` | string | no | Last refunded Stripe Charge ID when applicable. |
| `paidAt` / `failedAt` / `partialRefundedAt` / `refundedAt` | date | no | Status timestamps. |
| `failureReason` | string | no | Server-generated reason for failed checkout/payment. |
| `createdAt` / `updatedAt` | date | yes | |

**Indexes:**
- `{ buyerId: 1, createdAt: -1 }`.
- `{ sellerId: 1, createdAt: -1 }`.
- `{ sellerId: 1, paymentStatus: 1 }`.
- `{ paymentStatus: 1, createdAt: -1 }`.
- `{ orderStatus: 1, createdAt: -1 }`.
- `{ "items.productId": 1, buyerId: 1, paymentStatus: 1 }`.
- `{ stripePaymentIntentId: 1 }` unique sparse.
- `{ stripeCheckoutSessionId: 1 }` unique sparse.
- `{ orderNumber: 1 }` unique.

**State machine:**
```text
paymentStatus: pending -> paid | failed
               failed  -> paid (late async settlement)
               paid    -> partially_refunded | refunded
               partially_refunded -> partially_refunded (higher amount) | refunded
orderStatus:   pending -> completed | cancelled
               completed -> refunded (full refund only)
```

**Commission invariant:** `platformFee + sellerEarning === totalAmount` (exact integer minor units, never calculated from client input).

**Idempotency:** `stripeWebhookEvents` stores unique Stripe event IDs with `processing | processed | failed` status. Order transitions are additionally guarded by `paymentStatus`, so retries and duplicate fulfillment events cannot double-apply payment effects.

**Business rule:** all amounts are calculated from trusted product records; no price is accepted from the client.

### 4.7 `reviews`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | yes | |
| `productId` | ObjectId | yes | Indexed. |
| `buyerId` | string | yes | Indexed. |
| `sellerId` | string | yes | Denormalized for moderation/query convenience. |
| `orderId` | ObjectId | yes | Proof of verified purchase link. |
| `rating` | number | yes | Integer 1..5. |
| `comment` | string | no/yes | Text review (min/max length). |
| `isVisible` | boolean | yes | Default `true` (admin moderation). |
| `createdAt` / `updatedAt` | date | yes | |

**Indexes:**
- `{ productId: 1, buyerId: 1 }` **unique** (enforces one review per buyer per product).
- `{ productId: 1, createdAt: -1 }`.

## 5. Relationship integrity rules (application-level)

MongoDB has no foreign-key enforcement by default. The API must enforce:
- `product.categoryId` references an existing active category (on create/update).
- `product.sellerId` references an existing non-blocked seller.
- `order.productId/buyerId/sellerId` are consistent with the purchased product.
- `review.orderId` belongs to the same buyer and product and is paid.
- Deleting a category is blocked or soft-disabled when referenced by products.

## 6. Denormalization decisions

| Field | Location | Why | Risk / mitigation |
|---|---|---|---|
| `product.totalSales`, `averageRating`, `reviewCount` | products | Fast catalog display/sort | Update transactionally/logically on order-paid/review changes |
| `order.productSnapshot`, `order.sellerId` | orders | Historical accuracy; seller reporting | Snapshot is immutable after payment |
| `review.sellerId` | reviews | Seller moderation/queries | Set from product at creation |

## 7. Confirmed vs assumptions

### Confirmed
- Collections: users, categories, products, sellerApplications, orders, reviews.
- Product fields/status rules as specified; fileStorageKey private.
- String user IDs for Better Auth users; ObjectIds for business docs.

### Assumptions
- A-1: `price`/`amount` stored as integer minor units (cents). 
- A-2: One review per buyer per product (unique index) — matches "review a product only once".
- A-3: `orderNumber` is generated server-side (e.g., date + random suffix).
- A-4: Review `comment` max length ~1000 chars; rating integer 1-5.
- A-5: Soft-delete is preferred over hard-delete for categories/products with references.

## 8. Unresolved questions

1. Should product price allow `0` (free product)? If yes, order/payment flow differs.
2. Are prices single-currency (USD) only in v1?
3. Should we store `reviewCount` on product (recommended) in addition to `averageRating`?
4. Do we need seller payout ledger collections (`payouts`, `ledgerEntries`) for v1, or is order-level earning tracking enough?
5. Should category deletion be blocked when products exist, or soft-disabled only?
6. Should we use MongoDB transactions (replica set required) for order+sales-counter+entitlement updates?

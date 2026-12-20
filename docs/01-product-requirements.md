# 01 — Product Requirements Document (PRD)

## 1. Overview

**Product:** PixelMart  
**Type:** Production-ready multi-vendor digital product marketplace.  
**Purpose:** Enable creators (sellers) to list and sell digital products, buyers to discover and purchase them securely, and admins to govern the platform.

PixelMart is a web application with a Next.js frontend and an Express API backend, using MongoDB for persistence and third-party services for payments (Stripe), public image hosting (ImgBB), private digital file storage (S3-compatible object storage), and AI-powered product recommendations.

## 2. Goals

- Provide a trustworthy marketplace for digital goods with clear role separation (Admin, Seller, Buyer).
- Support a complete seller lifecycle: apply → approval → publish products → earn revenue.
- Support a complete buyer lifecycle: browse → purchase → secure download access → review.
- Enforce platform business rules server-side (status gating, ownership, purchase-verified reviews, commission).
- Keep the architecture simple, maintainable, and production-ready for a small-to-medium scale launch.

## 3. Non-goals (for initial release)

- Native mobile apps.
- Real-time chat/messaging between buyers and sellers.
- Multi-currency pricing, tax calculation engine, or invoicing/VAT compliance automation.
- Subscription products, bundles, auctions, or bidding.
- Affiliate/referral system.
- Marketplace-wide coupons/promotions engine (can be a later phase).
- Full-featured CMS for static pages.
- Automated content moderation / malware scanning pipeline (manual admin review is the initial control).

## 4. Personas and roles

| Role | Description | How obtained |
|---|---|---|
| **Buyer** | Default authenticated user. Can browse, purchase, download owned products, review purchased products, apply to become a seller. | Assigned automatically on registration. |
| **Seller** | Buyer with seller privileges. Can create/manage own products and view own sales/earnings. | Buyer applies; Admin approves the seller application. |
| **Admin** | Platform operator. Manages users, seller applications, product approvals, categories, and platform oversight. | Assigned by a trusted out-of-band process (seed/script/DB). Never self-assigned. |

A single user account has one primary role at a time. A Seller retains Buyer capabilities (can browse and purchase other sellers' products) unless business rules explicitly restrict it (e.g., cannot review own products).

## 5. Functional requirements

### 5.1 Authentication & account
- FR-AUTH-1: Users can register and sign in (email + password as baseline; provider extensible via Better Auth).
- FR-AUTH-2: New registrations receive the `buyer` role.
- FR-AUTH-3: Users cannot assign themselves `admin` or `seller` roles.
- FR-AUTH-4: Authenticated users can view and update their own profile (name, avatar, basic info).
- FR-AUTH-5: Admin can block/unblock users.
- FR-AUTH-6: Blocked users cannot perform authenticated actions (read-only public access at most).
- FR-AUTH-7: Sessions are managed by Better Auth; API verifies sessions on every protected request.

### 5.2 Seller application
- FR-SELLERAPP-1: A buyer can submit a seller application (store name, bio/description, supporting info).
- FR-SELLERAPP-2: A user cannot have more than one pending application at a time.
- FR-SELLERAPP-3: Admin can list, view, approve, or reject seller applications.
- FR-SELLERAPP-4: On approval, the user's role becomes `seller` and seller profile data is recorded.
- FR-SELLERAPP-5: On rejection, the user remains a buyer and can see the rejection reason; re-application policy is defined (see unresolved questions).

### 5.3 Categories (admin-managed)
- FR-CAT-1: Admin can create, update, and delete categories.
- FR-CAT-2: Categories have at minimum name, slug, description (optional), and active status.
- FR-CAT-3: Public users can list active categories.
- FR-CAT-4: A category with products cannot be hard-deleted destructively without a safe policy (soft-disable preferred).

### 5.4 Products
- FR-PROD-1: Sellers can create products with metadata (name, slug, descriptions, price, discountPrice, category, tags), public preview images (ImgBB), and a private digital file.
- FR-PROD-2: New products are created with `pending` status.
- FR-PROD-3: Admin approves or rejects submitted products; rejection includes a reason.
- FR-PROD-4: Only `approved` products are publicly accessible in listings and detail pages.
- FR-PROD-5: Sellers can view and manage (edit, archive) their own products.
- FR-PROD-6: Sellers cannot modify admin-owned moderation state except resubmitting per policy (see unresolved).
- FR-PROD-7: Public product listing supports server-side search, filters, sorting, and pagination.
- FR-PROD-8: Product detail shows public info, seller display info, ratings summary, and reviews.
- FR-PROD-9: Private file storage keys are never exposed publicly. Download is granted only to verified purchasers (and optionally the seller/admin) via a controlled backend endpoint.
- FR-PROD-10: Product images are uploaded to ImgBB; only resulting public URLs are stored.

### 5.5 Orders & payments
- FR-ORD-1: A buyer can purchase a digital product through Stripe.
- FR-ORD-2: The backend creates/controls the Stripe payment flow and verifies payment securely (server-side verification via Stripe webhooks / payment intent confirmation; never trust client-only success).
- FR-ORD-3: An order records buyer, seller, product snapshot/pricing, platform commission (10%), seller earning (90%), payment status, and timestamps.
- FR-ORD-4: An order becomes `paid` only after verified Stripe confirmation.
- FR-ORD-5: Buyers can view their order/purchase history.
- FR-ORD-6: Sellers can view their sales and earnings summaries.
- FR-ORD-7: Admin can view orders for oversight.
- FR-ORD-8: Refund/dispute handling is recorded (minimal v1: reflect Stripe event status; full refund workflow is an unresolved/policy item).

### 5.6 Reviews
- FR-REV-1: Only verified purchasers (buyer with a paid order for the product) can review a product.
- FR-REV-2: A buyer can review a product only once.
- FR-REV-3: Sellers cannot review their own products.
- FR-REV-4: Reviews include rating (e.g., 1–5) and text comment.
- FR-REV-5: Product rating aggregates (`averageRating`, review count) are updated consistently when reviews are created/updated/deleted (delete/update policy defined below).
- FR-REV-6: Public can read reviews for approved products.

### 5.7 AI recommendations
- FR-AI-1: The system provides AI-powered product recommendations (e.g., related products / personalized suggestions).
- FR-AI-2: AI recommendation requests are made through the backend (never direct from browser to AI provider with secret keys).
- FR-AI-3: Recommendations are based on safe, non-sensitive inputs (product metadata, category/tags, optionally user browsing/purchase context) and return product IDs/metadata from the catalog.
- FR-AI-4: The feature degrades gracefully if the AI provider is unavailable (fallback to rule-based related products).

### 5.8 Admin
- FR-ADMIN-1: Admin dashboard for managing users, seller applications, products, categories, and orders.
- FR-ADMIN-2: Admin can block/unblock users.
- FR-ADMIN-3: Admin can approve/reject seller applications and products.

## 6. Business rules (confirmed)

1. New registrations receive the `buyer` role.
2. Users cannot assign themselves `admin` or `seller` roles.
3. Buyers can apply to become sellers.
4. Admin approves or rejects seller applications.
5. Sellers can create and manage their own products.
6. New products must have `pending` status.
7. Admin approves or rejects submitted products.
8. Only approved products are publicly accessible.
9. Blocked users cannot perform authenticated actions.
10. Only verified purchasers can review products.
11. A buyer can review a product only once.
12. Sellers cannot review their own products.
13. Stripe payments must be verified securely on the backend.
14. Platform commission is 10%.
15. Seller earnings are 90%.
16. Digital product files must use private storage.
17. Never expose private file storage keys publicly.
18. Product search, filters, sorting, and pagination must be server-side.
19. AI recommendations must be requested through the backend.

## 7. Non-functional requirements

- **Security:** Role-based access control, server-side payment verification, private file access control, no secret leakage to client.
- **Data integrity:** Order/payment state transitions are validated; commission/earnings computed server-side.
- **Performance:** Server-side paginated queries; indexed MongoDB queries for catalog/search.
- **Maintainability:** Modular backend (feature modules), typed contracts, consistent error handling.
- **Scalability:** Stateless API; object storage for files; pagination; externalized services.
- **Observability:** Structured logs for auth failures, payment verification, file access, and admin actions.
- **Accessibility & UX:** Responsive UI, clear loading/error states, accessible forms.

## 8. Confirmed vs assumptions

### Confirmed (from requirements / existing scaffold)
- Stack: Next.js App Router + TS + Tailwind + shadcn/ui + Better Auth client; Express + TS + Mongoose + Better Auth server; MongoDB; Stripe; ImgBB; private object storage; AI API.
- Monorepo with `apps/web`, `apps/api`, `docs/`, root `package.json`, `pnpm-workspace.yaml`, `AGENTS.md`.
- Roles: Admin, Seller, Buyer. Collections: users, categories, products, sellerApplications, orders, reviews.
- All 19 business rules listed above.
- Existing product schema draft includes: categoryId, slug, descriptions, thumbnail/previewImages, fileStorageKey (select false), fileType/size, price/discountPrice, tags, status, rejectionReason, totalSales, averageRating, timestamps, and search indexes. `sellerId` is present but commented out in the scaffold.

### Assumptions (to validate)
- A-1: "Digital product" means a single downloadable file per product (v1). Multi-file bundles are out of scope.
- A-2: Email/password is the initial auth method; social providers may be added later via Better Auth.
- A-3: Seller can edit a product; editing an approved product either keeps it approved or moves it back to `pending` (policy choice). Recommended: significant edits re-require approval; metadata-only edits may stay approved — **needs confirmation**.
- A-4: A buyer can purchase the same product only once (digital license) — **needs confirmation** (affects review uniqueness and download entitlement).
- A-5: Prices are stored in USD cents (integer) to avoid floating-point errors.
- A-6: "Private object storage" will be an S3-compatible provider (e.g., AWS S3 / Cloudflare R2 / MinIO). The interface will be abstracted.
- A-7: AI provider is an HTTP LLM API (e.g., OpenAI-compatible) returning ranked product suggestions; exact provider/model is configurable via env.
- A-8: Admin account is seeded via script/env, not via public registration.
- A-9: Reviews are immutable after creation in v1 (no edit/delete by buyer) to simplify rating integrity; admin may remove abusive reviews — **needs confirmation**.
- A-10: Download links are short-lived signed URLs generated on demand.

## 9. Unresolved questions

1. Can a buyer re-apply after a seller application is rejected? Is there a cooldown?
2. Can a seller resubmit a rejected product? Does editing reset status to `pending`?
3. Can a buyer purchase the same digital product more than once?
4. Can buyers edit/delete their reviews? Can admins moderate/remove reviews?
5. What is the refund policy and how should refunds affect download access, earnings, and review eligibility?
6. Should sellers be able to "pause" an approved product (status `archived`/`hidden`) without admin re-approval to relist?
7. What file types/sizes are allowed for digital products?
8. Is there a maximum image count/size for ImgBB uploads?
9. Which AI provider/model and budget/rate limits are expected?
10. Do we need email notifications (application decision, order confirmation)? (Not in stack; would add dependency.)
11. Is there a seller payout mechanism in v1 (Stripe Connect) or only platform-side earnings tracking?
12. What is the expected launch scale (concurrent users, catalog size) to calibrate infra choices?
13. Should product ownership support "version updates" (seller uploads new file version, buyers get access)?

## 10. Acceptance criteria (high-level)

- A new user registers and receives buyer role; cannot self-elevate.
- Blocked user is denied authenticated actions.
- Buyer can submit seller application; admin can approve/reject; approval grants seller role.
- Seller can create product (pending); admin approves; product appears publicly; unapproved does not.
- Public catalog supports server-side search/filter/sort/pagination.
- Buyer completes Stripe checkout; backend verifies payment; paid order is recorded with 10%/90% split.
- Only verified purchaser can download (via signed URL) and submit one review; seller cannot review own product.
- AI recommendations endpoint returns relevant products and fails gracefully.
- Private file keys are never returned in public API responses.

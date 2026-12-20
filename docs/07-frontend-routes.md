# 07 — Frontend Route Planning (Next.js App Router)

## 1. Routing principles

- Use Next.js App Router under `apps/web/src/app`.
- Use **route groups** to separate layouts by audience.
- Protect dashboard routes with server-side session checks in layouts/pages (and middleware where helpful). API remains the real security boundary.
- Prefer Server Components for public catalog pages; use Client Components for interactive forms/dashboards.
- Keep URLs stable and SEO-friendly for public catalog (`/products/[slug]`).

## 2. Route map

### 2.1 Public routes

| Route | Purpose | Rendering | Notes |
|---|---|---|---|
| `/` | Home/landing (featured products, categories, CTA) | Server | Public. |
| `/products` | Product catalog with search/filter/sort/pagination | Server (reads searchParams) | All filtering via API query params. |
| `/products/[slug]` | Product detail page | Server | Only approved products; shows reviews, seller info, buy button. |
| `/categories` | Category listing | Server | Optional; can be on home. |
| `/categories/[slug]` | Category-filtered catalog | Server | Reuse catalog UI with category filter. |
| `/about` | Static info page | Static/Server | Optional. |
| `/contact` | Contact/support page | Static/Server | Optional placeholder. |

### 2.2 Auth routes (guest-oriented)

| Route | Purpose | Notes |
|---|---|---|
| `/sign-in` | Sign in | Better Auth client; redirect if already signed in. |
| `/sign-up` | Register | Creates buyer account by default. |
| `/forgot-password` | Request reset (optional) | Only if Better Auth email flow configured. |
| `/reset-password` | Reset password (optional) | Depends on email setup. |

### 2.3 Buyer/account routes (authenticated)

| Route | Purpose | Notes |
|---|---|---|
| `/account` | Account overview/profile | Protected. |
| `/account/orders` | Purchase history | Protected. |
| `/account/orders/[id]` | Order detail + download action | Protected; owner only. |
| `/account/reviews` | My reviews | Protected. |
| `/account/downloads` | Purchased/downloadable products | Protected (can be merged with orders). |
| `/account/become-seller` | Seller application form/status | Protected buyer; shows status if applied. |

### 2.4 Seller routes

| Route | Purpose | Notes |
|---|---|---|
| `/seller` | Seller dashboard overview | Seller only. |
| `/seller/products` | My products list (all statuses) | Seller only. |
| `/seller/products/new` | Create product | Seller only. |
| `/seller/products/[id]/edit` | Edit product | Seller owner only. |
| `/seller/orders` | Sales/orders for my products | Seller only. |
| `/seller/earnings` | Earnings summary | Seller only (derived from orders). |

### 2.5 Admin routes

| Route | Purpose | Notes |
|---|---|---|
| `/admin` | Admin dashboard overview | Admin only. |
| `/admin/users` | User management (block/unblock) | Admin only. |
| `/admin/seller-applications` | Application review queue | Admin only. |
| `/admin/seller-applications/[id]` | Application detail/review action | Admin only. |
| `/admin/products` | Product moderation queue | Admin only. |
| `/admin/products/[id]` | Product review/detail | Admin only. |
| `/admin/categories` | Category management | Admin only. |
| `/admin/orders` | Orders overview | Admin only. |

### 2.6 System/utility routes

| Route | Purpose | Notes |
|---|---|---|
| `/checkout/success` | Post-payment success landing | Verifies order state via API; does not trust query params alone. |
| `/checkout/cancel` | Payment canceled | Informational. |
| `/unauthorized` | 403 page | Friendly access denied. |
| `not-found.tsx` | 404 | Global. |
| `error.tsx` | Error boundary | Per segment as needed. |

## 3. Suggested route group layout

```text
src/app/
  layout.tsx
  globals.css
  (public)/
    layout.tsx                 # public header/footer
    page.tsx                   # home
    products/
      page.tsx
      [slug]/page.tsx
    categories/
      [slug]/page.tsx
  (auth)/
    layout.tsx                 # centered auth layout
    sign-in/page.tsx
    sign-up/page.tsx
  (dashboard)/
    account/
      layout.tsx               # requires auth
      page.tsx
      orders/page.tsx
      orders/[id]/page.tsx
      reviews/page.tsx
      become-seller/page.tsx
    seller/
      layout.tsx               # requires seller role
      page.tsx
      products/page.tsx
      products/new/page.tsx
      products/[id]/edit/page.tsx
      orders/page.tsx
      earnings/page.tsx
    admin/
      layout.tsx               # requires admin role
      page.tsx
      users/page.tsx
      seller-applications/page.tsx
      seller-applications/[id]/page.tsx
      products/page.tsx
      products/[id]/page.tsx
      categories/page.tsx
      orders/page.tsx
```

**Decision:** Use route groups/layout guards for role-specific areas.
- **Rationale:** Clear separation and shared layouts; easy to enforce server-side session checks per segment.
- **Assumption:** Exact grouping can be adjusted during implementation, but URL structure should remain close to this plan.

## 4. Data fetching strategy

| Page type | Strategy |
|---|---|
| Public catalog/detail | Server Component fetch to API (SEO-friendly). `cache: no-store` or short revalidate depending on freshness needs. |
| Auth/session-aware UI | Better Auth session in server components + client hooks where needed. |
| Dashboards/forms | Client Components + API calls (TanStack Query optional). |
| Mutations | Client actions calling API; revalidate/refresh on success. |

**Decision:** No direct DB access from web app.
- **Rationale:** API is the single business boundary; avoids duplicating rules.

## 5. UI component plan

- `components/ui/*`: shadcn/ui primitives (button, input, card, table, dialog, form, badge, dropdown, pagination, tabs, toast/sonner, skeleton).
- `components/common/*`: product card, rating stars, price badge, status badge, empty state, pagination controls.
- `components/layout/*`: navbar, footer, dashboard sidebar, page header.
- `features/*`: domain-specific composed components.

## 6. Navigation behavior

- Public navbar: Home, Products, Categories, Sign in / Sign up (or account menu).
- Authenticated menu: Account, Orders, Become a Seller (buyer), Seller Dashboard (seller), Admin (admin), Sign out.
- Role-aware sidebar in seller/admin areas.

## 7. Confirmed vs assumptions

### Confirmed
- Next.js App Router.
- shadcn/ui + Tailwind.
- Public catalog with server-side filtering/pagination.

### Assumptions
- A-1: No cart page in v1 (single-product direct checkout). If cart is added, add `/cart` and `/checkout`.
- A-2: Email verification/reset pages only if email delivery is configured.
- A-3: Middleware-based redirect may be used for coarse gating, but layouts do final role checks.

## 8. Unresolved questions

1. Is a cart required, or is direct "Buy now" sufficient for digital single-item purchases?
2. Should sellers have a public storefront page (`/sellers/[slug]`)?
3. Should product detail include AI recommendations section on the same page? (Recommended yes.)
4. Do we need dark mode in v1? (shadcn/Tailwind supports it; low cost.)

# PixelMart

PixelMart is a multi-vendor digital product marketplace built with:

- **Web:** Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui (`web/`, port `3000`)
- **API:** Express.js 5 + TypeScript + Mongoose (`api/`, port `8080`)
- **Auth:** Better Auth (Express integration + Next.js client)
- **Database:** MongoDB
- **Payments:** Stripe Checkout + signed webhook
- **Storage:** S3-compatible private bucket for digital files + ImgBB for public preview images

## Project structure

```text
pixelmart/
  api/    # Express + TypeScript backend
  docs/   # Planning and architecture docs
  web/    # Next.js + TypeScript frontend
```

## Prerequisites

- Node.js (LTS recommended)
- npm
- MongoDB (local or Atlas)
- Stripe account (test mode for development)
- S3-compatible storage bucket and ImgBB API key for real uploads

## Environment setup

Create environment files from the examples:

```powershell
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env
```

### API (`api/.env`)

Required:

- `DATABASE_URL` - MongoDB connection string
- `BETTER_AUTH_SECRET` - random secret (32+ chars)
- `BETTER_AUTH_URL` - API base URL (local: `http://localhost:8080`)
- `WEB_URL` - web origin (local: `http://localhost:3000`)

Payments and storage:

- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`, `STRIPE_CURRENCY`
- `DOWNLOAD_TOKEN_SECRET` - separate random secret for signed download/upload tokens (falls back to `BETTER_AUTH_SECRET`)
- `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `STORAGE_FORCE_PATH_STYLE`
- `IMGBB_API_KEY` - required for `POST /api/v1/uploads/images`
- `AI_API_KEY`, `AI_API_BASE_URL`, `AI_MODEL` - optional; recommendations use rule-based ranking when unset

Optional:

- `PORT` (default `8080`)
- `NODE_ENV` (default `development`)
- `TRUSTED_ORIGINS` (comma-separated; defaults to `WEB_URL`)

### Web (`web/.env`)

- `NEXT_PUBLIC_API_URL` - API base URL (local: `http://localhost:8080`)
- `NEXT_PUBLIC_APP_URL` - web URL (local: `http://localhost:3000`)

## Install

```powershell
cd api
npm install

cd ..\web
npm install
```

## Run (development)

Start the API:

```powershell
cd api
npm run dev
```

Start the web app:

```powershell
cd web
npm run dev
```

- API: `http://localhost:8080`
- Web: `http://localhost:3000`

## Main routes

### Web

- Public: `/`, `/explore`, `/products/[slug]`, `/about`, `/contact`, `/privacy`, `/terms`
- Auth: `/login`, `/register`, `/become-a-seller`, `/account/profile`
- Buyer: `/dashboard`, `/account/orders`, `/account/downloads`, `/account/history`, `/account/reviews`, `/checkout/success`, `/checkout/cancel`
- Seller: `/seller`, `/seller/products`, `/seller/products/add`, `/seller/products/[id]/edit`, `/seller/orders`, `/seller/earnings`, `/seller/reviews`
- Admin: `/admin`, `/admin/users`, `/admin/seller-applications`, `/admin/products`, `/admin/orders`, `/admin/payments`, `/admin/reviews`

### API (`/api/v1`)

- Auth: `/auth/*` (Better Auth mounted at `/api/auth/*`)
- Catalog: `/products`, `/products/slug/:slug`, `/products/:id/recommendations`, `/categories`, `/recommendations`
- Users: `/users/me`, `/users`, `/users/:id`, `/users/:id/block`, `/users/:id/unblock`
- Uploads: `/uploads/images`, `/uploads/product-file`
- Seller applications: `/seller-applications`
- Orders & payments: `/orders/checkout`, `/orders/webhook/stripe`, `/seller/orders`, `/admin/orders`, `/admin/payments`
- Reviews: `/reviews`, `/seller/reviews`, `/admin/reviews`

## Authentication (Better Auth)

- Better Auth handler is mounted on the API at `/api/auth/*`.
- The Next.js app uses `better-auth/react` client (`web/src/lib/auth-client.ts`).
- New registrations receive the `buyer` role by default.
- `role` and `isBlocked` are server-managed fields (`input: false`) and cannot be set by registration input.
- Protected API routes use server-side session verification and role/block middleware.
- Google OAuth requires configuring `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` in Better Auth before use.

### Auth pages

- `/register` - create account
- `/login` - sign in
- `/dashboard` - protected buyer overview

### Admin provisioning (secure)

Do not hardcode admin credentials. Register a normal user first, then promote by email:

```powershell
cd api
npm run promote-admin -- user@example.com
```

## Verification commands

API:

```powershell
cd api
npm run typecheck
npm test
npm run build
```

Web:

```powershell
cd web
npx tsc --noEmit
npm run lint
npm run build
```

<div align="center">

![PixelMart Banner](docs/assets/pixelmart-banner.svg)

# PixelMart

**A production-ready, multi-vendor digital products marketplace** — browse, purchase, sell, and securely download digital assets with Stripe-powered checkout and Gemini AI customer support.

[![🌐 Live Website](https://img.shields.io/badge/-Visit%20Website-7C3AED?style=for-the-badge&logo=vercel&logoColor=white)](https://pixelmart-client-three.vercel.app/)
[![⚡ Live API](https://img.shields.io/badge/-Explore%20API-111827?style=for-the-badge&logo=express&logoColor=white)](https://api-ten-jade-26.vercel.app/)

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.3-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=flat&logo=stripe&logoColor=white)](https://stripe.com/)
[![Better Auth](https://img.shields.io/badge/Better%20Auth-111827?style=flat&logo=auth0&logoColor=white)](https://www.better-auth.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini%20AI-4285F4?style=flat&logo=google&logoColor=white)](https://ai.google.dev/)
[![Tests](https://img.shields.io/badge/Tests-48%2F48%20passing-brightgreen?style=flat)](api/tests)
[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?style=flat&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## 🚀 Live Deployment

| Service | URL | Description |
| :--- | :--- | :--- |
| 🌐 **Web App** | [pixelmart-client-three.vercel.app](https://pixelmart-client-three.vercel.app/) | Next.js App Router storefront & role dashboards |
| ⚡ **REST API** | [api-ten-jade-26.vercel.app](https://api-ten-jade-26.vercel.app/) | Express API, Better Auth, Stripe webhooks & Gemini chat |

> **Tip:** Sign in with a buyer account to try checkout, downloads, and the AI support assistant. New accounts start with the `buyer` role; seller access is granted through the seller application review flow.

---

## ✨ Features

| | Capability | Details |
| :---: | :--- | :--- |
| 🛍️ | **Marketplace Catalog** | Paginated, searchable, filterable approved products; categories, tags, ratings, and related-product recommendations |
| 🔐 | **Authentication & Roles** | Better Auth email/password sessions with server-enforced `buyer`, `seller`, and `admin` roles and account blocking |
| 🧑‍💻 | **Seller Studio** | Seller application workflow, product CRUD, image/file uploads, sales & orders, earnings, and review management |
| 🛡️ | **Admin Console** | User management, application approvals, product moderation, orders, payments, and reviews |
| 💳 | **Stripe Checkout** | Server-computed pricing, 10% platform fee / 90% seller earning split, signed webhook settlement, and payment/order mismatch checks |
| 📦 | **Private Digital Downloads** | Files stored in an S3-compatible private bucket; short-lived signed download URLs issued only to the verified purchaser |
| 🖼️ | **Image Hosting** | Public product previews hosted via ImgBB; remote image hosts configured in Next.js |
| 🤖 | **Gemini AI Support** | Floating chat assistant with real catalog/category context, authenticated user's own orders only, conversation history, rate limiting, and strict no-invention guardrails |
| ⭐ | **Verified Reviews** | Only verified purchasers can leave one review per product; sellers and admins can moderate |
| 🔎 | **Smart Recommendations** | AI-assisted recommendations with a rule-based fallback when no AI key is configured |
| 🎨 | **Responsive UI** | Tailwind CSS + shadcn/ui components, dark-mode-ready styling, and role-aware marketplace navbar |

---

## 🧱 Tech Stack

```text
Frontend   Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Lucide · react-toastify
Backend    Express 5 · TypeScript · Mongoose · Zod · Better Auth · Stripe · @google/genai · AWS S3 SDK
Data       MongoDB (Atlas-compatible)
Media      ImgBB (public previews) · S3-compatible private object storage (digital files)
Hosting    Vercel (web + API) · MongoDB Atlas · Stripe Webhooks
Testing    Vitest + Supertest · TypeScript typecheck · ESLint · Next.js production build
```

---

## 🗺️ Architecture

```mermaid
flowchart LR
    subgraph Client["🖥️ Browser / Client"]
        WEB["Next.js 16 Web App<br/>App Router · Tailwind · shadcn/ui"]
    end

    subgraph API["⚡ Express API (Vercel)"]
        AUTH["Better Auth<br/>/api/auth/*"]
        ROUTES["REST Modules<br/>/api/v1/*"]
        GUARD["Auth · Role · Block<br/>Zod · Rate Limit"]
        AI["Gemini Service<br/>Server-side only"]
    end

    subgraph Data["🗄️ Persistence & Services"]
        DB[("MongoDB<br/>Users · Products · Orders · Chats")]
        STRIPE["Stripe<br/>Checkout + Webhooks"]
        S3["Private S3 Bucket<br/>Digital Files"]
        IMGBB["ImgBB<br/>Preview Images"]
        GEMINI["Google Gemini API"]
    end

    WEB <-->|"HTTPS / JSON + Session Cookie"| AUTH
    WEB <-->|"HTTPS / JSON"| ROUTES
    ROUTES --> GUARD
    GUARD --> DB
    AUTH --> DB
    ROUTES --> STRIPE
    STRIPE -->|"Signed Webhook"| ROUTES
    ROUTES --> S3
    ROUTES --> IMGBB
    ROUTES --> AI --> GEMINI
    AI -.->|"Authorized DB context"| DB
```

<details>
<summary>💳 Purchase & secure download flow</summary>

```mermaid
sequenceDiagram
    actor B as Buyer
    participant W as Web App
    participant A as Express API
    participant S as Stripe
    participant D as MongoDB / S3

    B->>W: Click Buy on approved product
    W->>A: POST /api/v1/orders/checkout
    A->>D: Create pending order (buyerId, server-computed price)
    A->>S: Create Checkout Session (metadata + idempotency key)
    A-->>W: Checkout URL
    B->>S: Complete payment
    S->>A: checkout.session.completed (signed webhook)
    A->>A: Verify signature, amount, currency, order & buyer metadata
    A->>D: Mark order paid/completed (grant entitlement)
    B->>W: Visit /account/downloads
    W->>A: Request download link
    A->>D: Verify buyer ownership + paid/completed status
    A-->>W: Short-lived signed S3 URL
    W->>B: Secure digital file download
```

</details>

---

## 👥 Role-Based Experience

| Role | Capabilities | Dashboard |
| :--- | :--- | :--- |
| 👤 **Guest** | Browse catalog, view product details, register, sign in | Public storefront |
| 🛒 **Buyer** | Purchase products, verified reviews, order history, downloads, apply to become a seller | `/dashboard`, `/account/*` |
| 🧑‍💻 **Seller** | Manage own products, uploads, sales/orders, earnings, reviews | `/seller/*` |
| 🛡️ **Admin** | Manage users, approve seller applications, moderate products/orders/payments/reviews | `/admin/*` |

**Security boundary:** `role` and `isBlocked` are server-managed fields and cannot be set during registration. Every protected route verifies the session, role, and block state on the server.

---

## 📁 Project Structure

```text
pixelmart/
├── api/                         # Express 5 + TypeScript backend (port 8080)
│   ├── src/
│   │   ├── app.ts               # Express app, CORS, security, rate limiting, routes
│   │   ├── config/              # Env validation & Better Auth server setup
│   │   ├── lib/                 # AppError, Gemini client, helpers
│   │   ├── middlewares/         # requireAuth, requireRole, requireNotBlocked, validateRequest
│   │   ├── modules/             # auth, users, categories, products, orders, reviews,
│   │   │                        # seller-applications, recommendations, uploads, chat
│   │   └── routes/index.ts      # Module route registry (/api/v1 + /api)
│   ├── tests/                   # Vitest unit & integration suites
│   └── .env.example
├── web/                         # Next.js 16 App Router frontend (port 3000)
│   ├── src/
│   │   ├── app/                 # Storefront, auth, buyer, seller & admin pages
│   │   ├── components/          # auth-nav, chat/support-chat, feature shells, ui/
│   │   └── lib/                 # auth-client, API helpers, utils
│   └── .env.example
├── docs/                        # Architecture, PRD, API, security & deployment docs
│   └── assets/                  # README visuals
└── README.md
```

---

## ⚙️ Quick Start

### Prerequisites

- **Node.js** LTS and **npm**
- **MongoDB** (local instance or MongoDB Atlas)
- **Stripe** account (test mode for local development)
- **S3-compatible** bucket & **ImgBB** API key for real uploads
- **Google Gemini** API key for the AI support assistant

### 1. Install dependencies

```powershell
cd api
npm install

cd ..\web
npm install
```

### 2. Configure environment

```powershell
Copy-Item api\.env.example api\.env
Copy-Item web\.env.example web\.env
```

See [Environment Variables](#-environment-variables) below, then fill in your real credentials. **Never commit `.env` files or expose server keys with a `NEXT_PUBLIC_` prefix.**

### 3. Run locally

```powershell
# Terminal 1 — API (http://localhost:8080)
cd api
npm run dev

# Terminal 2 — Web (http://localhost:3000)
cd web
npm run dev
```

### 4. Promote an admin (secure bootstrap)

Register a normal account first, then promote it via the CLI — no hardcoded admin credentials:

```powershell
cd api
npm run promote-admin -- you@example.com
```

---

## 🔐 Environment Variables

### API (`api/.env`)

| Variable | Purpose | Required |
| :--- | :--- | :---: |
| `DATABASE_URL` | MongoDB connection string | ✅ |
| `BETTER_AUTH_SECRET` | Random 32+ char session secret | ✅ (prod) |
| `BETTER_AUTH_URL` | API base URL (e.g. `http://localhost:8080`) | ✅ (prod) |
| `WEB_URL`, `TRUSTED_ORIGINS` | Frontend origin & CORS allowlist | Recommended |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe checkout + webhook verification | ✅ (prod) |
| `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`, `STRIPE_CURRENCY` | Checkout redirect URLs and currency | Optional |
| `DOWNLOAD_TOKEN_SECRET` | Signs short-lived download/upload URLs | Recommended |
| `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, `STORAGE_FORCE_PATH_STYLE` | Private S3-compatible file storage | ✅ for uploads |
| `IMGBB_API_KEY` | Public preview image hosting | ✅ for image uploads |
| `GEMINI_API_KEY` | Server-side Gemini AI customer support | ✅ for chat |
| `GEMINI_MODEL` | Gemini model override (default: `gemini-3.5-flash-lite`) | Optional |
| `AI_API_KEY`, `AI_API_BASE_URL`, `AI_MODEL` | Optional AI recommendations (rule-based fallback otherwise) | Optional |
| `PORT`, `NODE_ENV`, `STRIPE_API_BASE_URL` | Server config (`STRIPE_API_BASE_URL` dev/test only) | Optional |

### Web (`web/.env`)

| Variable | Purpose | Example |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | API base URL | `http://localhost:8080` |
| `NEXT_PUBLIC_APP_URL` | Public web URL | `http://localhost:3000` |

---

## 🔌 API Overview

All business routes are mounted under `/api/v1` (also aliased at `/api`); Better Auth is mounted at `/api/auth/*`.

| Domain | Endpoints |
| :--- | :--- |
| 🔐 Auth | `/api/auth/*` (Better Auth handler), `/api/v1/auth/*` |
| 🛍️ Catalog | `/products`, `/products/slug/:slug`, `/categories`, `/recommendations`, `/products/:id/recommendations` |
| 👤 Users | `/users/me`, `/users`, `/users/:id`, `/users/:id/block`, `/users/:id/unblock` |
| 🧑‍💻 Seller | `/seller/products`, `/seller/orders`, `/seller/reviews`, `/seller-applications` |
| 🛡️ Admin | `/admin/products`, `/admin/orders`, `/admin/payments`, `/admin/reviews`, `/admin/*` |
| 💳 Orders | `/orders/checkout`, `/orders`, `/orders/:id`, `/orders/webhook/stripe` |
| ⭐ Reviews | `/reviews`, `/reviews/product/:productId/summary` |
| 🖼️ Uploads | `/uploads/images`, `/uploads/product-file` |
| 🤖 AI Support | `POST /chat/message`, `GET /chat/history`, `DELETE /chat/history` |

**Chat security:** authenticated + non-blocked users only, per-IP rate limiting (20 req/min), 1,000-character input cap, 20s Gemini timeout, and order context strictly scoped to `buyerId = session user`. The API key never reaches the browser.

---

## 🧪 Verification

```powershell
# API
cd api
npm run typecheck     # TypeScript check
npm test              # Vitest — 48/48 tests passing
npm run build         # Production compile

# Web
cd web
npx tsc --noEmit      # TypeScript check
npm run lint          # ESLint
npm run build         # Next.js production build (39 routes)
```

| Check | Result |
| :--- | :---: |
| API typecheck / build / tests | ✅ Pass (48/48) |
| Web typecheck / lint / build | ✅ Pass (39 routes) |
| Gemini SDK live response | ✅ Verified with `gemini-3.5-flash-lite` |
| Secrets scanned in frontend bundles | ✅ No server keys exposed |

---

## 🚢 Deployment

PixelMart is deployed as two Vercel projects backed by MongoDB Atlas:

1. **API** → [api-ten-jade-26.vercel.app](https://api-ten-jade-26.vercel.app/) — set all `api/.env` variables in Vercel project settings; point `BETTER_AUTH_URL` to the API URL and `WEB_URL` / `TRUSTED_ORIGINS` to the web URL.
2. **Web** → [pixelmart-client-three.vercel.app](https://pixelmart-client-three.vercel.app/) — set `NEXT_PUBLIC_API_URL` to the deployed API URL and `NEXT_PUBLIC_APP_URL` to the web URL.
3. **Stripe** — register `https://<api-domain>/api/v1/orders/webhook/stripe` as a webhook endpoint and set `STRIPE_WEBHOOK_SECRET` accordingly.
4. **MongoDB Atlas** — allow the Vercel deployment egress and set `DATABASE_URL`.
5. **Domain / CORS** — keep `TRUSTED_ORIGINS`, `STRIPE_SUCCESS_URL`, and `STRIPE_CANCEL_URL` aligned with the live web domain.

---

## 📚 Documentation

Detailed design notes live in the [`docs/`](docs/) directory:

- [01 — Product Requirements](docs/01-product-requirements.md)
- [02 — System Architecture](docs/02-system-architecture.md)
- [04 — Database Design](docs/04-database-design.md)
- [05 — Auth & Authorization](docs/05-auth-and-authorization.md)
- [06 — API Plan](docs/06-api-plan.md)
- [07 — Frontend Routes](docs/07-frontend-routes.md)
- [09 — Security](docs/09-security.md)
- [12 — Deployment](docs/12-deployment.md)

---

## 🗺️ Roadmap

- [ ] Admin category management UI
- [ ] Google OAuth sign-in configuration
- [ ] Shared Redis-backed rate limiting for multi-instance deployments
- [ ] Expanded automated E2E coverage for live checkout and chat flows

---

## 🤝 Contributing

1. Fork the repository and create a feature branch.
2. Keep secrets in `.env` (git-ignored) and never expose them via `NEXT_PUBLIC_*`.
3. Run the typecheck, lint, test, and build commands above before opening a pull request.
4. Keep API authorization server-side and aligned with the existing module structure.

---

<div align="center">

Built with ❤️ for creators and teams who ship fast.

**[🌐 Visit PixelMart](https://pixelmart-client-three.vercel.app/)** · **[⚡ API Docs Base](https://api-ten-jade-26.vercel.app/)**

</div>

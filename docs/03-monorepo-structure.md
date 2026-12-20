# 03 — Monorepo Architecture & Folder Structure

> **Update (2026-12-21):** Package manager is **npm** (not pnpm). Keep the structure guidance, but use npm/npm workspaces and `package-lock.json` where this doc mentions pnpm. See `docs/00-decision-update-auth.md`.

## 1. Target repository layout

```text
pixelmart/
  .gitignore
  .npmrc                        # pnpm settings (optional: shamefully-hoist as needed)
  package.json                  # workspace scripts (dev/build/lint/typecheck/test)
  pnpm-workspace.yaml
  pnpm-lock.yaml
  AGENTS.md                     # repo-level agent/contributor instructions
  README.md                     # setup/run overview
  .env.example                  # documents required env vars (no secrets)

  apps/
    web/                        # Next.js (App Router) frontend
      package.json
      next.config.ts
      tsconfig.json
      postcss.config.mjs
      components.json           # shadcn/ui config
      .env.example
      public/
      src/
        app/                    # App Router routes (route groups)
          (public)/
          (auth)/
          (buyer)/
          (seller)/
          (admin)/
          layout.tsx
          globals.css
        components/
          ui/                   # shadcn/ui primitives
          common/               # shared presentational components
          forms/
          layout/
        features/               # feature-oriented UI (products, cart/checkout, reviews, etc.)
          auth/
          catalog/
          products/
          seller/
          admin/
          orders/
          reviews/
        lib/
          api-client.ts         # fetch wrapper (base URL, credentials, error handling)
          auth-client.ts        # Better Auth client
          utils.ts
          validators/            # client-side form schemas (optional)
        hooks/
        types/
        constants/

    api/                        # Express backend
      package.json
      tsconfig.json
      .env.example
      src/
        server.ts               # bootstrap
        app.ts                  # express app wiring
        config/
          env.ts                # typed env loading/validation
          db.ts                 # mongoose connect
          auth.ts               # Better Auth server config
          stripe.ts
          storage.ts
          imgbb.ts
          ai.ts
        modules/
          auth/                 # Better Auth mount / auth-related helpers
          users/
          categories/
          products/
          seller-applications/
          orders/
          reviews/
          recommendations/
          uploads/              # image/file upload orchestration
        middlewares/
          requireAuth.ts
          requireRole.ts
          requireNotBlocked.ts
          validateRequest.ts
          globalErrorHandler.ts
          notFound.ts
        lib/
          errors/               # AppError classes
          response.ts           # success/error response helpers
          pagination.ts
          slug.ts
          stripe.ts             # stripe client wrapper
          storage.ts            # S3-compatible storage abstraction
          imgbb.ts              # ImgBB client
          ai.ts                 # AI provider client
        types/
          express.d.ts          # Request augmentation (user/session)
        utils/
      tests/                    # or colocated __tests__ (see testing doc)

  docs/
    01-product-requirements.md
    02-system-architecture.md
    03-monorepo-structure.md
    04-database-design.md
    05-auth-and-authorization.md
    06-api-plan.md
    07-frontend-routes.md
    08-backend-modules.md
    09-security.md
    10-roadmap.md
    11-testing-strategy.md
    12-deployment.md
```

## 2. Workspace configuration (planned)

### `pnpm-workspace.yaml`
```yaml
packages:
  - "apps/*"
```

### Root `package.json` (responsibility)
- Private workspace root.
- Scripts that orchestrate workspaces (examples): `dev`, `dev:web`, `dev:api`, `build`, `lint`, `typecheck`, `test`.
- No runtime app dependencies at root.

**Decision:** Use pnpm workspaces only; no Turborepo/Nx initially.
- **Rationale:** Small two-app repo; pnpm workspace scripts are enough. Adds no tooling overhead.
- **Assumption:** If build orchestration becomes painful, add Turborepo later.

## 3. App responsibilities

### `apps/web`
- Next.js App Router UI and routing.
- Better Auth client for sign-in/sign-up/session.
- Server-side data fetching for public catalog pages where appropriate.
- Client-side interactions for dashboards/forms.
- No direct access to MongoDB, Stripe secrets, storage keys, or AI keys.

### `apps/api`
- Express REST API (`/api/v1`).
- Better Auth server mounted at `/api/auth/*`.
- Session verification and RBAC.
- All business logic and integrations.
- Webhook endpoint for Stripe.

## 4. Shared code strategy

**Decision:** No shared runtime package in v1.
- **Rationale:** Only two apps; premature shared package adds build/config complexity. Share contracts by convention (documented types) and keep validation authoritative on the API.
- **Assumption:** If duplication becomes real (e.g., DTO types, zod schemas), add `packages/shared` later.

**What to avoid:** Do not share Mongoose models or server-only code with the web app.

## 5. Naming and conventions

- API package name: `@pixelmart/api` (rename from `express-typescript-backend`).
- Web package name: `@pixelmart/web`.
- TypeScript strict mode in both apps.
- ESM in API (already used). Web follows Next.js defaults.
- Feature-module naming: kebab-case folders, `*.controller.ts`, `*.service.ts`, `*.route.ts`, `*.model.ts`, `*.schema.ts` (validation), `*.types.ts`.

## 6. Current state vs target

| Area | Current | Target | Action |
|---|---|---|---|
| Root workspace | Missing | `pnpm-workspace.yaml`, root `package.json`, root `AGENTS.md` | Create in Phase 0 |
| Folder names | `web/`, `api/` at root | `apps/web`, `apps/api` | Move during Phase 0 (or keep top-level and adjust workspace — **decision needed**) |
| Package manager | npm lockfiles present | pnpm | Migrate in Phase 0; remove `package-lock.json` |
| Docs | Missing | `docs/` planning docs | Created now (planning) |
| API package name | `express-typescript-backend` | `@pixelmart/api` | Rename in Phase 0 |
| API structure | single `products` module | full module set + middlewares/lib | Incremental by phases |
| Web structure | default Next starter | route groups + features + ui components | Incremental by phases |
| Env files | `.env` may exist locally | `.env.example` committed, `.env` ignored | Add examples; ensure gitignore |

## 7. Decision: keep `web/` and `api/` vs move to `apps/`

**Recommended:** Move to `apps/web` and `apps/api` to match the stated architecture exactly.
- **Rationale:** Matches the explicit requirement; scales if more apps/packages are added.
- **Small-scope alternative:** Keep `web/` and `api/` at root and set `packages: ["web", "api"]`. Simpler migration but deviates from the stated structure.

**Assumption:** We will follow the explicitly requested `apps/` structure during implementation.

## 8. Confirmed vs assumptions

### Confirmed
- pnpm monorepo with `apps/web`, `apps/api`, `docs/`, `package.json`, `pnpm-workspace.yaml`, `AGENTS.md`.

### Assumptions
- No shared package initially.
- Root-level README and `.env.example` will be added during Phase 0.
- `apps/` migration will be performed as a tracked refactor (preserve git history where practical).

## 9. Unresolved questions

1. Should we keep the existing scaffold in place and migrate in-place, or recreate apps inside `apps/`? (Recommendation: migrate in-place to preserve history.)
2. Is a root `README.md` required by the assignment/grader?
3. Should CI be added at root from day one (GitHub Actions) or later? (See deployment/testing docs.)

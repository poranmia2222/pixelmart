# 12 — Deployment Strategy

## 1. Deployment goals

- Simple, reproducible deployments for a pnpm monorepo with separate web and API apps.
- Secure secret management.
- Clear separation of dev/staging/production environments.
- Minimal operational overhead for v1.

## 2. Recommended topology

| Component | Recommended hosting (example) | Notes |
|---|---|---|
| Web (`apps/web`) | Vercel | Native Next.js support; easy preview deployments. |
| API (`apps/api`) | Render / Railway / Fly.io / VPS | Long-running Node/Express process; supports webhooks. |
| MongoDB | MongoDB Atlas | Managed DB, backups, network controls. |
| Private file storage | S3-compatible (AWS S3 / Cloudflare R2 / MinIO hosted) | Private bucket + signed URLs. |
| Public images | ImgBB | As required by spec. |
| Payments | Stripe | Webhook endpoint publicly reachable. |
| AI | Configured AI API provider | Server-side key only. |

**Decision:** Deploy web and API as separate services.
- **Rationale:** Matches architecture; independent scaling and clearer secrets boundary.
- **Alternative:** Single VPS behind reverse proxy serving both (also viable; more ops work).

## 3. Environment configuration

### Web (`apps/web`) env vars (planned)
```env
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_AUTH_URL=           # usually same as API base or /api/auth
```

Only `NEXT_PUBLIC_*` values may be exposed to browser. No secrets.

### API (`apps/api`) env vars (planned)
```env
NODE_ENV=
PORT=
DATABASE_URL=

# Better Auth
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=                # API public base URL
BETTER_AUTH_TRUSTED_ORIGINS=    # web origin(s)

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_SUCCESS_URL=
STRIPE_CANCEL_URL=
STRIPE_CURRENCY=usd
# Development/test only; rejected when NODE_ENV=production.
# STRIPE_API_BASE_URL=http://localhost:8099

# ImgBB
IMGBB_API_KEY=

# Private storage (S3-compatible)
STORAGE_ENDPOINT=
STORAGE_REGION=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY_ID=
STORAGE_SECRET_ACCESS_KEY=
STORAGE_FORCE_PATH_STYLE=       # useful for MinIO

# AI
AI_PROVIDER=
AI_API_KEY=
AI_MODEL=
AI_BASE_URL=                    # if applicable

# App
APP_WEB_URL=
```

**Rules:**
- Never commit real `.env` files.
- Use platform secret managers.
- Use separate Stripe keys/webhooks per environment.

## 4. Build & run commands (planned)

### Web
- Install: `pnpm install --frozen-lockfile`
- Dev: `pnpm --filter @pixelmart/web dev`
- Build: `pnpm --filter @pixelmart/web build`
- Start: `pnpm --filter @pixelmart/web start`

### API
- Install: `pnpm install --frozen-lockfile`
- Dev: `pnpm --filter @pixelmart/api dev`
- Build: `pnpm --filter @pixelmart/api build`
- Start: `pnpm --filter @pixelmart/api start`

(Names assume Phase 0 renames packages; adjust if kept as-is.)

## 5. CI/CD pipeline (recommended)

### CI (on PR)
- Checkout
- Setup Node + pnpm
- Install (`--frozen-lockfile`)
- Typecheck
- Lint
- Test
- Build

### CD
- **Web:** auto-deploy on merge to main (Vercel). Preview deploys for PRs.
- **API:** auto-deploy on merge to main (Render/Railway/Fly). Run build then start.
- **Migrations/schema changes:** Mongoose is schema-at-app-level; for index/seed changes, run a scripted migration/seed step.

## 6. Stripe webhook deployment notes

- Expose `POST /api/v1/orders/webhook/stripe` publicly over HTTPS.
- Configure Stripe webhook endpoint to API production URL.
- Use webhook signing secret from Stripe dashboard.
- Ensure raw body is preserved for signature verification (no JSON body parsing before verification on that route).
- Test with Stripe CLI in dev/staging.

## 7. Storage & file handling

- Private bucket must block public access.
- API generates short-lived signed download URLs.
- CORS on storage bucket only if direct browser upload is later introduced (not required for API-mediated upload).
- Set lifecycle/cleanup policy for orphaned uploads (future enhancement).

## 8. Observability & operations

- Health check endpoint: `/api/v1/health`.
- Structured logs (stdout) collected by hosting platform.
- Error monitoring (optional but recommended): Sentry.
- Uptime monitoring on web and API health endpoints.
- DB backups enabled in Atlas.

## 9. Production hardening checklist

- [ ] HTTPS everywhere.
- [ ] Correct CORS/trusted origins.
- [ ] Secure cookies.
- [ ] Rate limiting enabled.
- [ ] Helmet/security headers enabled.
- [ ] Env secrets set in platform (no defaults).
- [ ] Stripe webhook secret configured.
- [ ] Private storage bucket non-public.
- [ ] Admin seeded securely.
- [ ] Indexes created.
- [ ] Log/alert monitoring enabled.

## 10. Rollback strategy

- Web: redeploy previous Vercel build.
- API: redeploy previous image/build.
- DB: backward-compatible schema changes; avoid destructive migrations without backup.
- Payments/webhooks: keep idempotent handlers so retries are safe.

## 11. Confirmed vs assumptions

### Confirmed
- Separate web and API apps.
- Stripe, ImgBB, private object storage, AI integrations.
- Production-ready mindset.

### Assumptions
- A-1: Vercel for web and a managed Node host for API (exact provider not mandated).
- A-2: MongoDB Atlas for production.
- A-3: No Kubernetes required for v1.
- A-4: A single-region deployment is sufficient initially.

## 12. Unresolved questions

1. Which hosting provider will be used for the API?
2. Which S3-compatible storage provider will be used?
3. Do we need preview/staging environment or only dev + prod?
4. Who owns domain/DNS and SSL certificate setup?
5. Is there a budget constraint that affects provider choice (e.g., free tier only)?
6. Are automated DB backups and restore tests required by the assignment?

# 09 — Security Requirements

## 1. Security principles

- **Deny by default.** Routes are private unless explicitly public.
- **Server-side enforcement.** Frontend checks are UX only; API enforces all business rules.
- **Least privilege.** Role-based access; users access only their own resources unless admin.
- **No secret leakage.** Secrets only in API env; never in web bundle, logs, or API responses.
- **Defense in depth.** Validate input, enforce authz, verify payments, constrain file access.

## 2. Authentication & session security

- Use Better Auth for password hashing and session management (do not implement custom password crypto).
- Configure secure cookies in production: `HttpOnly`, `Secure`, appropriate `SameSite`, scoped domain/path.
- Configure trusted origins/CORS explicitly (no wildcard with credentials).
- Session verification on every protected API request.
- Logout invalidates session.
- Blocked users are denied authenticated actions; block check runs on every protected request.
- Admin role is never self-assigned; registration input cannot set role/isBlocked.

**Assumptions:**
- Rate-limit auth endpoints (sign-in/sign-up/password reset) to reduce brute-force risk.
- Add optional email verification before sensitive actions if email delivery is configured.

## 3. Authorization controls

| Control | Requirement |
|---|---|
| RBAC | Enforce `buyer/seller/admin` roles server-side. |
| Ownership | Seller can mutate only own products; buyer can access only own orders/downloads/reviews. |
| Blocked users | `isBlocked=true` => no authenticated actions. |
| Product visibility | Only `approved` products are publicly accessible. |
| Product creation | Force `status=pending`; ignore client moderation fields. |
| Seller application | Only buyers can apply; one pending application at a time; only admin decides. |
| Reviews | Only verified purchaser; one per buyer per product; seller cannot review own product. |

## 4. Payment security (Stripe)

- Stripe secret key and webhook secret are server-only env vars.
- Create payment intents/checkout sessions on the API only.
- Amount/price is calculated from server-side product data; never trust client-sent amount.
- Verify payment via Stripe webhook signature (`Stripe-Signature`) using raw request body.
- Webhook handler is idempotent (handle retries/event duplication safely).
- Order becomes `paid` only after verified Stripe confirmation.
- Store Stripe IDs (`paymentIntentId`, `sessionId`, `eventId` as needed) for reconciliation.
- Do not expose internal payment secrets or full Stripe objects unnecessarily.

## 5. File & upload security

### Private digital files
- Store digital product files in private object storage.
- Store only internal `fileStorageKey` in DB; `select: false` in Mongoose.
- Never expose `fileStorageKey` in any public/list/detail API response.
- Download access requires authenticated, non-blocked, verified purchaser (paid order) or explicitly authorized admin flow.
- Issue short-lived signed download URLs (or stream through API) and log access.

### Public images (ImgBB)
- Upload via API (server holds ImgBB key).
- Validate image type/size/count before upload.
- Store only returned public URL and relevant metadata.
- Do not trust client-provided arbitrary image URLs for privileged fields without validation policy (prefer API-uploaded URLs).

### Upload validation (assumptions)
- Images: allowlist MIME types (`image/jpeg`, `image/png`, `image/webp`), max size (e.g., 5 MB), max count.
- Product files: allowlist types (zip/pdf/etc., to be confirmed), max size (e.g., 100 MB or provider limit).
- Sanitize filenames; generate storage keys server-side.

## 6. Input validation & API hardening

- Validate all request params/query/body with schema validation (Zod recommended).
- Whitelist sortable/filterable fields; never pass raw query objects to Mongoose.
- Enforce pagination caps (`limit` max).
- Use Mongoose schema validation as secondary defense.
- Prevent mass assignment: pick allowed fields explicitly in services.
- Sanitize/limit text lengths (names, descriptions, reviews).
- Return generic auth errors (do not reveal whether email exists where inappropriate).

## 7. Data protection & privacy

- Do not return password hashes, session secrets, storage keys, or provider secrets.
- Minimize PII in logs.
- Use HTTPS in production.
- Keep `.env` files out of git; commit `.env.example` only.
- Apply least-privilege DB/storage/Stripe keys.

## 8. Web security

- CORS: allow only known web origins; `credentials: true` only for those origins.
- CSRF: rely on Better Auth's built-in protections and same-site cookie policy; avoid cookie-auth GET mutations.
- XSS: React escapes by default; avoid `dangerouslySetInnerHTML`. If rich text is ever added, sanitize.
- Clickjacking: set `X-Frame-Options` / CSP `frame-ancestors` as appropriate.
- Content Security Policy: add baseline CSP in production (allow required domains only).
- Security headers: use Helmet on API and appropriate Next.js headers.

## 9. Abuse prevention & observability

- Rate limit sensitive endpoints: auth, checkout, uploads, AI recommendations.
- Log auth failures, admin actions, moderation decisions, webhook verification failures, and download grants.
- Alert on repeated webhook signature failures or abnormal checkout failures.
- Add request IDs for tracing.

## 10. Dependency & operational security

- Pin/lock dependencies (pnpm lockfile).
- Run `pnpm audit` in CI (advisory).
- Keep secrets in deployment platform secret manager.
- Separate dev/staging/prod credentials.
- Backup MongoDB and test restore procedure.

## 11. Confirmed vs assumptions

### Confirmed
- Blocked users cannot perform authenticated actions.
- Only verified purchasers can review products.
- Stripe payments verified securely on backend.
- Private digital files; never expose storage keys.
- AI requests through backend.

### Assumptions
- A-1: Rate limiting will be added (e.g., express-rate-limit / upstream gateway).
- A-2: Helmet is used for API security headers.
- A-3: MongoDB Atlas / managed DB with network restrictions in production.
- A-4: Signed URLs expire in a short window (e.g., 5-15 minutes).

## 12. Unresolved questions

1. Do we need malware scanning for uploaded digital files?
2. Do we need CAPTCHA on sign-up/sign-in?
3. Is email verification mandatory before purchase/review?
4. What is the maximum allowed product file size?
5. Do we need audit-log persistence in DB (separate collection) or are app logs sufficient for v1?
6. Are there compliance requirements (GDPR/account deletion/data export)?

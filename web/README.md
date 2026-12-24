# PixelMart Web

Next.js 16 App Router frontend for PixelMart. See the [root README](../README.md) for full setup, environment variables, and API details.

## Development

From `web/`, ensure `web/.env` is configured (`NEXT_PUBLIC_API_URL=http://localhost:8080`), install dependencies, then run:

```powershell
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API must be running on `http://localhost:8080` for catalog, auth, checkout, and upload features.

## Verification

```powershell
npx tsc --noEmit
npm run lint
npm run build
```

## Deployment

Deploy to Vercel from the repository root with `web` as the project directory and set `NEXT_PUBLIC_API_URL` to the deployed API URL. Configure the matching origin in the API's `WEB_URL` / `TRUSTED_ORIGINS` and Better Auth settings.

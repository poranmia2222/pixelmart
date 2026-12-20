# PixelMart

PixelMart is a multi-vendor digital product marketplace foundation built with:

- **Web:** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **API:** Express.js + TypeScript + Mongoose
- **Auth:** Better Auth (Express integration + Next.js client)
- **Database:** MongoDB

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
- `BETTER_AUTH_URL` - API base URL (local: `http://localhost:5000`)
- `WEB_URL` - web origin (local: `http://localhost:3000`)

Optional:

- `PORT` (default `5000`)
- `NODE_ENV` (default `development`)
- `TRUSTED_ORIGINS` (comma-separated; defaults to `WEB_URL`)

### Web (`web/.env`)

- `NEXT_PUBLIC_API_URL` - API base URL (local: `http://localhost:5000`)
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

- API: `http://localhost:5000`
- Web: `http://localhost:3000`

## Authentication (Better Auth)

- Better Auth handler is mounted on the API at `/api/auth/*`.
- The Next.js app uses `better-auth/react` client (`web/src/lib/auth-client.ts`).
- New registrations receive the `buyer` role by default.
- `role` and `isBlocked` are server-managed fields (`input: false`) and cannot be set by registration input.
- Protected API routes use server-side session verification and role/block middleware.

### Auth pages

- `/register` - create account
- `/login` - sign in
- `/dashboard` - protected session example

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
npm run build
```

Web:

```powershell
cd web
npx tsc --noEmit
npm run lint
npm run build
```

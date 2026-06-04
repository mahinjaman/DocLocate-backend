# Deploying the backend to Vercel

This backend is configured to run on Vercel as a **serverless function** (not a
long-lived `node` server). The Express app is exported from
[`api/index.ts`](api/index.ts) and every request is routed to it by
[`vercel.json`](vercel.json).

## What's already set up

| File | Purpose |
| --- | --- |
| `api/index.ts` | Serverless entry — connects to MongoDB (cached) and hands the request to the Express app |
| `vercel.json` | Builds the function with `@vercel/node` and routes all paths (`/(.*)`) to it |
| `src/config/database.ts` | Reuses an existing Mongoose connection across warm invocations |
| `.vercelignore` | Keeps `node_modules`, `dist`, `.env` out of the upload |

You do **not** run `npm run build` / `app.listen()` on Vercel — those are only for
running the API the traditional way (`npm start`).

## Prerequisites

- **MongoDB Atlas** (or any internet-reachable MongoDB). Serverless functions
  cannot reach `localhost`, so the local-mongo URI won't work in production.
  In Atlas → **Network Access**, allow `0.0.0.0/0` (Vercel uses dynamic IPs).
- A **Vercel** account.

## Deploy

### Option A — Vercel dashboard (Git)

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project → Import** your repo.
3. Set **Root Directory** to `backend` (this repo is a multi-folder workspace).
4. Leave Build/Output settings empty — `vercel.json` handles it.
5. Add the environment variables below, then **Deploy**.

### Option B — Vercel CLI

```bash
npm i -g vercel
cd backend
vercel          # first run: link/create the project
vercel --prod   # production deployment
```

## Environment variables (set these in Vercel → Settings → Environment Variables)

| Key | Example / notes |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your **Atlas** connection string |
| `JWT_SECRET` | a long random string |
| `JWT_EXPIRES_IN` | `7d` |
| `ADMIN_EMAIL` | `admin@clinic.local` |
| `ADMIN_PASSWORD` | a strong password |
| `CORS_ORIGINS` | your deployed frontend + dashboard URLs, comma-separated, e.g. `https://clinic-portal.vercel.app,https://clinic-admin.vercel.app` |
| `API_PREFIX` | `/api/v1` (optional — this is the default) |

> `PORT` is **not** needed on Vercel.

## After deploying

- Your API base URL will be: **`https://<your-project>.vercel.app/api/v1`**
- Health check: open `https://<your-project>.vercel.app/api/v1/health` → `{"success":true,...}`
- Point the clients at it: set `VITE_API_BASE_URL=https://<your-project>.vercel.app/api/v1`
  in `frontend/.env` and `dashboard/.env`, and make sure those clients' deployed
  origins are listed in `CORS_ORIGINS`.

## Seeding production data

Seed scripts are run **locally against the production database** (Vercel only runs
the API, not one-off scripts). With your Atlas `MONGODB_URI` in `backend/.env`:

```bash
cd backend
yarn seed:admin   # create/reset the admin user only (safe)
yarn seed:fake    # add sample clinics + reviews (additive)
# yarn seed       # ⚠ wipes clinics/categories/users, then reseeds
```

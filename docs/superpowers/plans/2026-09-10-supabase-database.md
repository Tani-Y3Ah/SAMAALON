# Supabase as Database for Local + Vercel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Use Supabase Postgres for both local dev and Vercel production.

**Architecture:** Config-only change. Prisma CLI (`prisma.config.ts` via `env("DATABASE_URL")`) and runtime (`lib/prisma.ts` via `PrismaPg`) both read solely from `DATABASE_URL`. No schema, adapter, auth, or middleware code changes.

**Tech Stack:** Prisma 7 (`@prisma/client` 7.9.1, `@prisma/adapter-pg`), PostgreSQL on Supabase, Next.js on Vercel.

## Global Constraints

- `DATABASE_URL` value is never committed, never pasted in chat. User sets it directly in local `.env` and Vercel dashboard.
- `.env*` is gitignored; only `.env.example` is committed.
- Preserve Edge-safe split: `lib/auth.config.ts` / `lib/auth.ts`, `middleware.ts` untouched.
- No rotation of `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`, `ADMIN_EMAIL`.
- Fresh Supabase DB: apply migrations, do not baseline/resolve unless drift is proven.
- Supabase host: `db.nnczxxdmmzpqaptinxsw.supabase.co:5432`, database `postgres`, user `postgres`.

---

### Task 1: Local `.env` — point at Supabase (user-side)

**Files:**

- Modify: `SAMAALON/.env:2` (`DATABASE_URL=...` line only)

**Interfaces:**

- Consumes: Supabase password (user-held, percent-encoded)
- Produces: `DATABASE_URL="postgresql://postgres:<ENCODED-PW>@db.nnczxxdmmzpqaptinxsw.supabase.co:5432/postgres?schema=public"` available to Prisma CLI + runtime

- [ ] **Step 1: User sets DATABASE_URL in local `.env`**
- [ ] **Step 2: Verify redacted value points at Supabase** (never print secret)

```bash
npx prisma migrate status
```

Expected: `1 migration found ... not yet applied: 20260821162135_init` on empty DB.

### Task 2: Apply migrations to empty Supabase DB

**Files:**

- Read: `prisma/migrations/20260821162135_init/`, `prisma.config.ts:4-12`
- No modifications.

- [ ] **Step 1: Check status**

```bash
npx prisma migrate status
```

Expected: pending `20260821162135_init`.

- [ ] **Step 2: Deploy**

```bash
npx prisma migrate deploy
```

Expected: `Applying migration 20260821162135_init...` then `All migrations have been successfully applied.`

- [ ] **Step 3: Regenerate + build**

```bash
npx prisma generate
npm run build
```

Expected: client generates (verified 2026-09-10: Prisma Client v7.10.0 in 473ms); Next build succeeds.

- [ ] **Step 4: Commit (only non-secret files)**

```bash
git add .env.example docs/superpowers/plans/2026-09-10-supabase-database.md
git commit -m "docs: point database docs at Supabase"
```

Note: `.env` is gitignored and must never be staged.

### Task 3: Vercel Production (+ Preview) — point at Supabase (user-side)

**Files:** none in repo. Vercel Dashboard → Project → Settings → Environment Variables.

- [ ] **Step 1: Set `DATABASE_URL`** = Supabase URI (encoded password) for Production + Preview
- [ ] **Step 2: Verify untouched:** `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAIL`; do NOT add `AUTH_URL`
- [ ] **Step 3: Redeploy** (`prisma generate && next build` runs automatically)

### Task 4: Smoke-test both environments

- [ ] Local `npm run dev` → `/`, `/login` → Google Sign-In → `/admin` → one read/write
- [ ] Production `https://samaalon.vercel.app` same flow; confirm rows in Supabase Table Editor

Separate from the known `redirect_uri_mismatch` fix (Google Console redirect URI registration).

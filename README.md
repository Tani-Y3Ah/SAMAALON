# SAMAALON

<img width="1900" height="1078" alt="image" src="https://github.com/user-attachments/assets/43a72db4-7d92-4b1c-b79a-d15875333b98" />

> **Minimalist Samal Island travel and accommodation discovery platform** — discover beaches, accommodations, room types, amenities, maps, blogs, ratings, and reviews. Browsing is open to everyone; signing in with Google unlocks favorites, reviews, and profile, and accommodation booking links open Facebook. There are no in-site reservations or payments.

**Docs (English only):** start at [`docs/README.md`](./docs/README.md)

## Features

### Public site

- **Home** — featured beaches, popular accommodations, things to do, latest blog posts, and an About Samal section.
- **Beaches** — searchable, filterable listing with sticky filter bar; detail pages with a photo mosaic + fullscreen lightbox, amenities, map link, entrance/opening info, and approved guest reviews.
- **Accommodations** — listing and detail pages with photo mosaic + fullscreen lightbox, amenities, contact/socials, room-type cards (each with a multi-photo carousel whose photos open the same fullscreen lightbox), and approved guest reviews.
- **Reviews** — 1–5 star rating, visited month/year, travel type (Business, Couples, Family, Friends, Solo), title, comment (up to 2,500 characters), up to 5 photos, and policy agreement. Dedicated review pages (`/beaches/[slug]/review`, `/accommodations/[slug]/review`) submit with **Continue** and return to `#reviews`. Submitted reviews are approved immediately and appear as rating dots `4.0 ●●●●○ (N)`, avatar/name, visited month/year, title, `Month Year • Travel type`, body, photo thumbnails, and "Written on …".
- **Blog** — category pills and search bar that stick under the header on scroll; article pages.
- **Favorites / Profile** — signed-in users save beaches and accommodations (rounded heart buttons), and see their **My Submitted Reviews** as the same review cards used on public pages.
- **About & navigation** — responsive minimalist layout with Playfair Display / Plus Jakarta Sans typography.

### Admin

- Google sign-in restricted to the single `ADMIN_EMAIL` account (`ADMIN` role checked server-side by middleware).
- Dashboard with CRUD for beaches, accommodations, room types, blog posts, and blog categories.
- Accommodations and room types accept **multiple remote image URLs and multi-file uploads**; existing images can be removed.
- Review management page for admins.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, Server Actions, Route Handlers) + React 19 + TypeScript
- Tailwind CSS v4
- PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- Auth.js v5 (NextAuth beta) with Google OAuth
- Zod validation, Vitest + Testing Library
- Optional Cloudinary image hosting, optional Google Maps embed

## Getting started

<!-- coderabbit-ai-generated:v1 -->

<!-- coderabbit-ai-generated-section:v1:8d1556d55d1aa63f6f5bbec16072cddf397cc884ef594bbb74a5d2696393a4e1 -->

Requires **Docker Desktop** (with Docker Compose v2), **Node 22+**, **npm 10+**, and GNU Make. Docker runs PostgreSQL; Next.js runs on the host.

Copy [`.env.example`](./.env.example) to `.env`, fill in the required values, and point `DATABASE_URL` at the local Docker Postgres (`localhost:5432`). Install host dependencies once, then start the development environment:

```bash
npm install
make dev                   # start Postgres in Docker, apply migrations, run next dev on the host
```

The app runs at <http://localhost:3000>. `make dev` stops any running Docker `app` container so port 3000 is free, starts only the bundled `db` service, applies pending Prisma migrations, and runs `next dev` in your terminal. Stop Next.js with Ctrl+C; `make stop` stops the database container and keeps the Postgres data volume. `make clean` deletes Docker volumes, including all local database data. Run `make help` for all commands.

Set `DOCKER_DATABASE_URL` in `.env` only if you want the Docker `app` container (used by `make build` / `make start`) to use a hosted database instead of the bundled `db` service.

Without make (host Next.js):

```bash
docker compose up -d --wait db
npm install
npm run db:generate
npx prisma migrate deploy
npm run dev
```

Prisma client generation does not create the database tables. Seeding is optional and manual only (see [Database](#database)).

<!-- /coderabbit-ai-generated:v1 -->

### Environment

Copy [`.env.example`](./.env.example) to `.env` (local) and fill in what you need:

| Variable                                                               | Purpose                                                                                                              |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                         | PostgreSQL connection string for host-side tooling; the app container uses the bundled `db` service by default       |
| `DOCKER_DATABASE_URL`                                                  | Optional: PostgreSQL connection string used inside the app container instead of the bundled `db` service             |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`   | Local Docker Postgres settings                                                                                       |
| `APP_PORT`                                                             | Host port for the Docker app service (default `3000`)                                                                |
| `PRISMA_STUDIO_PORT`                                                   | Optional host port for Prisma Studio (default `5555`)                                                                |
| `AUTH_SECRET`                                                          | Auth.js session secret (e.g. `openssl rand -base64 32`)                                                              |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`                                 | Google OAuth client credentials                                                                                      |
| `ADMIN_EMAIL`                                                          | The one email that receives the `ADMIN` role on sign-in                                                              |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional: review photos go to Cloudinary instead of local disk; admin image uploads always save to `public/uploads/` |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`                                      | Optional: Google Maps embed (otherwise `googleMapsUrl` strings are used)                                             |

### Photo uploads

Admin image uploads and review photos accept JPEG/PNG/WebP up to **5 MB per file**; Server Actions allow up to **50 MB** per request so multi-file uploads fit in one action. When Cloudinary env vars are set, review photos go to Cloudinary; otherwise they fall back to `public/uploads/`, which is fine locally but **not persistent on serverless hosting** — set Cloudinary for production review photos. Admin image uploads always write to `public/uploads/` (local disk only); on serverless hosting use remote image URLs or mount persistent storage instead of relying on uploaded admin files.

## Database

```bash
npm run db:generate     # regenerate Prisma client
npm run db:migrate      # prisma migrate dev (create/apply migrations)
npm run db:studio       # Prisma Studio
npm run db:seed         # optional manual development demo baseline
```

- Migrations live in `prisma/migrations`; the schema is `prisma/schema.prisma`.
- Production Vercel deployments run `prisma migrate deploy` before building (using session pooler port `5432` when `DATABASE_URL` points at Supabase's transaction pooler on `6543`); preview deployments skip migrations because previews share the production database.
- **Seeding is manual only.** Never wire the seed into install, build, deploy, or startup, never reset the database for seeding, and never let the seed overwrite or fake real user data (users, reviews, favorites, admin-authored content). See [`AGENTS.md`](./AGENTS.md) for the full data-ownership rules.

## Scripts

| Script                                                         | What it does                               |
| -------------------------------------------------------------- | ------------------------------------------ |
| `npm run dev`                                                  | Next.js dev server                         |
| `npm run build`                                                | Prisma generate + Next.js production build |
| `npm run start`                                                | Production server                          |
| `npm run lint`                                                 | ESLint                                     |
| `npm run format` / `format:check`                              | Prettier write / check                     |
| `npm test` / `test:watch` / `test:ui`                          | Vitest with coverage / watch / UI          |
| `npm run db:generate` / `db:migrate` / `db:studio` / `db:seed` | Prisma commands                            |

## Routes

- Public: `/`, `/beaches`, `/beaches/[slug]`, `/beaches/[slug]/review`, `/accommodations/[slug]`, `/accommodations/[slug]/review`, `/blog`, `/blog/[slug]`, `/about`, `/favorites`, `/profile`, `/login`
- Admin (`/admin`): dashboard, beaches, accommodations (with room types), blog (with categories), reviews
- API: `/api/auth/[...nextauth]`, `/api/reviews`, `/api/reviews/[id]`, `/api/favorites`, `/api/search`, `/api/blog/suggestions`, `/api/admin/suggestions`

## Docs

| Doc                                             | Purpose                        |
| ----------------------------------------------- | ------------------------------ |
| [01-prd.md](./docs/01-prd.md)                   | Goals, roles, flows, non-goals |
| [02-architecture.md](./docs/02-architecture.md) | Stack, architecture, structure |
| [03-database.md](./docs/03-database.md)         | Entities, ERD, tables          |
| [04-features.md](./docs/04-features.md)         | Features & UX                  |
| [05-auth.md](./docs/05-auth.md)                 | Auth & security                |
| [06-admin.md](./docs/06-admin.md)               | Admin dashboard                |
| [07-roadmap.md](./docs/07-roadmap.md)           | Phases and build order         |
| [design.md](./docs/design.md)                   | Design system and UI notes     |

These docs were written during planning; where they differ from the code, the code is the source of truth.

> **Lockfile rule:** Do not delete `package-lock.json`. After any `package.json` change, run `npm install` locally and commit the updated `package-lock.json`. CI uses `npm ci` (`ci.yml:27`) which requires the lockfile to be in sync — if it is missing or stale, CI fails with `Missing: @emnapi/* from lock file`.

**License:** MIT — see [LICENSE](./LICENSE)

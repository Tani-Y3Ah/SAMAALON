# SAMAALON Docs

Documentation for the SAMAALON Samal Island travel and accommodation discovery platform. All docs are English-only and live in `docs/`.

These documents were written during planning and are partly historical. Where a doc disagrees with the code, the code wins. For setup, scripts, routes, and environment variables, see the root [README.md](../README.md).

## Docs index

| Doc                                        | Purpose                                        |
| ------------------------------------------ | ---------------------------------------------- |
| [overview.md](./overview.md)               | Original docs index, glossary, and conventions |
| [01-prd.md](./01-prd.md)                   | Product requirements, roles, flows, non-goals  |
| [02-architecture.md](./02-architecture.md) | Stack, architecture, project structure         |
| [03-database.md](./03-database.md)         | Entities, ERD (Mermaid), tables                |
| [04-features.md](./04-features.md)         | Beach/accommodation/review/blog/search UX      |
| [05-auth.md](./05-auth.md)                 | Google OAuth, sessions, RBAC                   |
| [06-admin.md](./06-admin.md)               | Admin dashboard CRUD and moderation            |
| [07-roadmap.md](./07-roadmap.md)           | Phases and exit criteria                       |
| [design.md](./design.md)                   | Design system, colors, components              |

Planning notes from earlier work live in [`superpowers/plans/`](./superpowers/plans/).

## Implementation status

The app is implemented beyond the planning baseline:

- Next.js 16 App Router + React 19 + TypeScript + Tailwind CSS v4.
- PostgreSQL + Prisma 7, local Postgres via Docker Compose (`Makefile`: `make install`, `make dev`, `make stop`).
- Google sign-in via Auth.js v5; a single `ADMIN_EMAIL` account receives `ADMIN` role and can access `/admin` (verified server-side in `middleware.ts`).
- Public beaches, accommodations, blog, favorites, profile, and dedicated review pages with 1–5 ratings, visited month/year, travel type, title, text, up to 5 photos, immediate approval, and review cards shared between public pages and the profile.
- Photo mosaics + shared fullscreen lightbox (`components/ui/Lightbox.tsx`) for detail galleries and room-type cards; multi-photo carousels on listing cards.
- Admin multi-image support (remote URLs + multi-file uploads) for accommodations and room types; 5 MB per file, 50 MB Server Action body limit.
- Review photos go to Cloudinary when its env vars are set; otherwise they fall back to `public/uploads/`. Admin image uploads always write to `public/uploads/` (local filesystem only; use remote URLs or persistent storage in production, and configure Cloudinary for review-photo durability on serverless hosts).
- Manual-only, idempotent baseline seed (`npm run db:seed`); never auto-run and never touches real user-generated data (see root [AGENTS.md](../AGENTS.md)).

## Conventions

- Diagrams use Mermaid.
- Paths are relative to the repo root, e.g. `app/(public)/beaches/page.tsx`.
- Update this index when adding a new doc.

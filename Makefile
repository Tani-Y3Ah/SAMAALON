.PHONY: install db dev stop test

# One-time setup: install deps and generate Prisma client
install:
	npm install && npm run db:generate

# Start local Postgres (no-op if already running)
db:
	docker compose up -d --wait db

# Start the app: local Postgres + Next.js dev server
# Clear .next/dev first: on Windows, Turbopack can keep a stale route manifest
# that makes dynamic/API routes 404 (e.g. /api/auth/providers, /beaches/[slug]).
dev: db
	node -e "require('fs').rmSync('.next/dev',{recursive:true,force:true})" && npm run dev

# Stop local containers
stop:
	docker compose down

test:
	npm test

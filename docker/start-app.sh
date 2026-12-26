#!/bin/sh
set -e

if [ -z "${DATABASE_URL:-}" ]; then
  encode() {
    node -p 'encodeURIComponent(process.argv[1])' "$1"
  }
  DATABASE_URL="postgresql://$(encode "${POSTGRES_USER:-samaalon}"):$(encode "${POSTGRES_PASSWORD:-samaalon}")@db:5432/$(encode "${POSTGRES_DB:-samaalon}")?schema=public"
  export DATABASE_URL
fi

npx prisma migrate deploy
exec npm run dev

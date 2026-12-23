#!/bin/sh
npm run db:studio -- --port 5555 --browser none &
studio=$!
node docker/studio-proxy.js &
proxy=$!

cleanup() {
  kill "$studio" "$proxy" 2>/dev/null
  pkill -f 'prisma studio' 2>/dev/null
}
trap cleanup EXIT INT TERM

echo "Prisma Studio is available at http://localhost:5555"
wait "$studio"

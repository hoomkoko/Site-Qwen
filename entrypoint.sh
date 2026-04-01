#!/bin/sh
set -e

# Fix ownership of bind-mounted directories.
# Coolify creates host directories as root; the app runs as nextjs (uid 1001).
# This entrypoint runs as root, fixes permissions, then drops to nextjs.
chown -R nextjs:nodejs /app/public/uploads /app/public/fotolar /app/public/logolar 2>/dev/null || true

# Validate that DATABASE_URL is set before attempting anything.
if [ -z "$DATABASE_URL" ]; then
  echo "FATAL: DATABASE_URL environment variable is not set. Aborting." >&2
  exit 1
fi

# Run DB migrations as nextjs user, then start the server.
# Also start background cron job for cleanup (expires PENDING bookings, cleans cart reservations).
exec su-exec nextjs sh -c "
  prisma migrate deploy &&
  (while true; do
    sleep 1800
    curl -s -X POST http://localhost:3000/api/cron/cleanup \
      -H \"Authorization: Bearer \${CRON_SECRET}\" || true
  done) &
  node server.js
"

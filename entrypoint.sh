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
# --skip-generate: client was already generated at build time; skip here.
# --schema: explicit path so prisma CLI doesn't need prisma.config.ts (which
#   imports "prisma/config" — unavailable in the standalone production image).
exec su-exec nextjs sh -c "prisma migrate deploy --schema=prisma/schema.prisma --skip-generate && node server.js"

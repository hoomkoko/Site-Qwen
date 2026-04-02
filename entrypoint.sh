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

# Wait for PostgreSQL to be ready before running migrations.
# This prevents a race condition where the app starts before DB is fully up
# after a compose restart, which shows as "failed to load / tries again".
echo "Waiting for database to be ready..."
MAX_RETRIES=30
RETRY=0
until su-exec nextjs sh -c 'node -e "
  const { Pool } = require(\"pg\");
  const p = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 2000 });
  p.query(\"SELECT 1\").then(() => { p.end(); process.exit(0); }).catch(() => { p.end(); process.exit(1); });
"' 2>/dev/null; do
  RETRY=$((RETRY + 1))
  if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
    echo "ERROR: Database not reachable after ${MAX_RETRIES} attempts. Aborting." >&2
    exit 1
  fi
  echo "  DB not ready, retrying in 2s... (${RETRY}/${MAX_RETRIES})"
  sleep 2
done
echo "Database is ready."

# Write the run script to a temp file to avoid shell quoting issues with
# embedded double-quotes and CRLF line-ending problems on Linux.
cat > /tmp/sealand-run.sh << 'RUNSCRIPT'
#!/bin/sh
set -e
prisma migrate deploy
# Background cron: run cleanup every 30 minutes
(while true; do
  sleep 1800
  curl -s -X POST http://localhost:3000/api/cron/cleanup \
    -H "Authorization: Bearer ${CRON_SECRET}" || true
done) &
exec node server.js
RUNSCRIPT

exec su-exec nextjs sh /tmp/sealand-run.sh
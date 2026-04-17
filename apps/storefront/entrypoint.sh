#!/bin/sh
set -e

log() {
  printf '[entrypoint] %s\n' "$1"
}

# Fix ownership of bind-mounted directories.
# Coolify creates host directories as root; the app runs as nextjs (uid 1001).
# This entrypoint runs as root, fixes permissions, then drops to nextjs.
log "Fixing runtime directory ownership..."
mkdir -p /app/apps/storefront/public/uploads /app/public/uploads 2>/dev/null || true
chown -R nextjs:nodejs /app/apps/storefront/public/uploads /app/public/uploads /app/apps/storefront/public/fotolar /app/apps/storefront/public/logolar 2>/dev/null || true

# Validate that DATABASE_URL is set before attempting anything.
if [ -z "$DATABASE_URL" ]; then
  echo "FATAL: DATABASE_URL environment variable is not set at runtime. In Coolify, add DATABASE_URL under Environment Variables and keep it available at build time if needed." >&2
  exit 1
fi

log "Runtime environment validated (DATABASE_URL present)."

# Wait for PostgreSQL to be ready before running migrations.
log "Waiting for database to be ready..."
MAX_RETRIES=30
RETRY=0
until su-exec nextjs node -e "
  const { Pool } = require('pg');
  const p = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 2000 });
  p.query('SELECT 1').then(() => { p.end(); process.exit(0); }).catch(() => { p.end(); process.exit(1); });
" 2>/dev/null; do
  RETRY=$((RETRY + 1))
  if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
    echo "ERROR: Database not reachable after ${MAX_RETRIES} attempts. Aborting." >&2
    exit 1
  fi
  log "Database not ready yet, retrying in 2s... (${RETRY}/${MAX_RETRIES})"
  sleep 2
done
log "Database connection check passed."

# Resolve any previously failed migrations so deploy can proceed.
# This handles P3009 errors from partial migration failures.
FAILED_MIGRATION=$(su-exec nextjs node -e "
  const { Pool } = require('pg');
  const p = new Pool({ connectionString: process.env.DATABASE_URL });
  p.query(\"SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NULL AND rolled_back_at IS NULL LIMIT 1\")
    .then(r => { if (r.rows.length) console.log(r.rows[0].migration_name); p.end(); })
    .catch(() => p.end());
" 2>/dev/null || true)

if [ -n "$FAILED_MIGRATION" ]; then
  log "Found failed migration: $FAILED_MIGRATION. Marking it as rolled back before deploy."
  su-exec nextjs prisma migrate resolve --rolled-back "$FAILED_MIGRATION" || true
fi

# Run migrations then start server as nextjs user.
# The cleanup cron uses cron.js (Node built-in http) - no curl/wget needed.
log "Running prisma migrate deploy..."
su-exec nextjs prisma migrate deploy

log "Starting background cron loop..."
su-exec nextjs sh -c '(while true; do sleep ${CRON_INTERVAL_SECONDS:-1800}; node /app/apps/storefront/cron.js || true; done) &'

log "Starting Next.js standalone server..."
exec su-exec nextjs node /app/apps/storefront/server.js

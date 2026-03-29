#!/bin/sh
set -e

# Fix ownership of bind-mounted directories.
# Coolify creates host directories as root; the app runs as nextjs (uid 1001).
# This entrypoint runs as root, fixes permissions, then drops to nextjs.
chown -R nextjs:nodejs /app/public/uploads /app/public/fotolar /app/public/logolar 2>/dev/null || true

# Run migrations then hand off to the app (as nextjs user via su-exec)
exec su-exec nextjs sh -c "npx prisma migrate deploy && node server.js"

#!/bin/bash
set -euo pipefail

# ─── SeaLand Production Deploy Script ────────────────────
# Usage: ./scripts/deploy.sh
# Run on: Hostinger VPS (Ubuntu)

APP_DIR="/var/www/sealand"
BRANCH="main"

echo "═══════════════════════════════════════"
echo "  SeaLand — Production Deploy"
echo "═══════════════════════════════════════"

cd "$APP_DIR"

# 1. Pull latest code
echo ""
echo "▸ Pulling latest from $BRANCH..."
git pull origin "$BRANCH"

# 2. Install dependencies
echo ""
echo "▸ Installing dependencies..."
npm ci --omit=dev

# 3. Run Prisma migrations
echo ""
echo "▸ Running database migrations..."
npx prisma migrate deploy

# 4. Generate Prisma client
echo ""
echo "▸ Generating Prisma client..."
npx prisma generate

# 5. Build Next.js
echo ""
echo "▸ Building Next.js..."
npm run build

# 6. Restart PM2
echo ""
echo "▸ Restarting PM2..."
pm2 restart ecosystem.config.js --update-env

# 7. Save PM2 process list
pm2 save

echo ""
echo "═══════════════════════════════════════"
echo "  ✓ Deploy complete!"
echo "═══════════════════════════════════════"
echo ""
echo "  Status:  pm2 status"
echo "  Logs:    pm2 logs sealand"
echo "  Monitor: pm2 monit"
echo ""

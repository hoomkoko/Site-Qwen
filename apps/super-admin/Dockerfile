# ── Stage 1: Dependencies ─────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV HUSKY=0

COPY package.json package-lock.json* ./
COPY packages/ ./packages/
COPY apps/super-admin/package.json ./apps/super-admin/package.json

# Use ci (lockfile-driven) with retry on transient network failures
RUN npm ci --prefer-offline || npm ci --prefer-offline || npm ci

# ── Stage 2: Build ────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV SKIP_NEXT_TYPECHECK=1
ENV NODE_OPTIONS="--max-old-space-size=4096"
ENV NEXT_PUBLIC_GOOGLE_MAPS_KEY="AIzaSyDRU30_UESwfiIsuVfvAoXQV9VSvY03fIM"

COPY --from=deps /app/node_modules ./node_modules
COPY . .

WORKDIR /app/apps/super-admin
RUN mkdir -p public && npm run typecheck && npm run build

# ── Stage 3: Production Runner ────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3002
ENV HOSTNAME="0.0.0.0"
ENV NEXT_PUBLIC_GOOGLE_MAPS_KEY="AIzaSyDRU30_UESwfiIsuVfvAoXQV9VSvY03fIM"

RUN apk add --no-cache wget

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/super-admin/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/super-admin/.next/standalone/apps/super-admin/ ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/super-admin/.next/standalone/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/apps/super-admin/.next/static ./.next/static
COPY apps/super-admin/entrypoint.sh /entrypoint.sh

RUN chmod +x /entrypoint.sh

EXPOSE 3002

HEALTHCHECK --interval=15s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3002/api/health || exit 1

USER nextjs

ENTRYPOINT ["/entrypoint.sh"]

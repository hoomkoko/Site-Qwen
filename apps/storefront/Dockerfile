# ── Stage 1: Dependencies ─────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Monorepo: copy workspace manifests for dependency resolution
COPY package.json package-lock.json* ./
COPY packages/ ./packages/
COPY apps/storefront/package.json ./apps/storefront/package.json
COPY apps/storefront/prisma ./apps/storefront/prisma/
COPY apps/storefront/prisma.config.ts ./apps/storefront/

# Install all workspace dependencies (dev + prod) for build.
# Using npm install instead of npm ci because the lock file is generated on
# Windows which omits Linux-specific optional deps (@emnapi/runtime, etc.).
RUN npm install

# Generate Prisma Client (must run from storefront dir so prisma.config.ts resolves correctly)
WORKDIR /app/apps/storefront
RUN npx prisma generate

# ── Stage 2: Build ────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

# Coolify "Available at Buildtime" → docker --build-arg olarak gelir
# ARG tanımı olmadan bu değişkenler build sırasında ULAŞILAMAZ
ARG DATABASE_URL
ARG JWT_SECRET
ARG NODE_ENV=production
ARG NEXT_PUBLIC_BASE_URL

ENV DATABASE_URL=$DATABASE_URL
ENV JWT_SECRET=$JWT_SECRET
ENV NODE_ENV=$NODE_ENV
ENV NEXT_PUBLIC_BASE_URL=$NEXT_PUBLIC_BASE_URL
ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
COPY --from=deps /app/apps/storefront/src/generated ./apps/storefront/src/generated

WORKDIR /app/apps/storefront
RUN npm run build

# ── Stage 3: Production Runner ────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# su-exec: lightweight setuid/setgid helper (like gosu but for Alpine)
# wget: used by healthcheck; curl: Coolify's built-in health probe also needs curl
RUN apk add --no-cache su-exec wget curl

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/storefront/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/src/generated ./src/generated
COPY --from=deps --chown=nextjs:nodejs /app/apps/storefront/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/prisma.config.ts ./prisma.config.ts

# Install prisma CLI globally and symlink it into local node_modules so that
# prisma.config.ts (which does `import { defineConfig } from "prisma/config"`)
# can resolve the "prisma" package at runtime.
RUN npm install -g prisma@7.5.0 && \
    mkdir -p /app/node_modules && \
    ln -s "$(npm root -g)/prisma" /app/node_modules/prisma

COPY apps/storefront/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# cron.js uses Node.js built-in http — no curl/wget needed for cleanup job
COPY --chown=nextjs:nodejs apps/storefront/cron.js /app/cron.js

RUN mkdir -p /app/public/uploads /app/public/fotolar /app/public/logolar /app/logs && \
    chown -R nextjs:nodejs /app/public/uploads /app/public/fotolar /app/public/logolar /app/logs

# Mark upload directory as a volume for runtime persistence.
# Do NOT volume-mount fotolar/ and logolar/ — they contain static assets
# baked into the image at build time. Mounting a volume hides them.
VOLUME ["/app/public/uploads"]

EXPOSE 3000

# Tell Docker (and Coolify) how to health-check this container.
# Uses wget which is already installed; start_period gives migrations time to run.
HEALTHCHECK --interval=15s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

# Entrypoint runs as root, fixes bind-mount permissions, then drops to nextjs
ENTRYPOINT ["/entrypoint.sh"]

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
# In a monorepo build Next.js standalone preserves the directory structure, so
# server.js lives at apps/storefront/ inside the standalone output, not at root.
# Copy the app-level subtree to /app so server.js is at /app/server.js.
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/standalone/apps/storefront/ ./
# Copy the shared node_modules produced by standalone (minimal production set).
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/standalone/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/src/generated ./src/generated
COPY --from=deps --chown=nextjs:nodejs /app/apps/storefront/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/apps/storefront/prisma.config.ts ./prisma.config.ts

# Install prisma CLI globally with ALL transitive deps (including @prisma/dev and
# its many deps like valibot, pathe, hono, etc.). --ignore-scripts skips the
# postinstall that downloads engine binaries (~50 MB each) — we copy those from
# the deps stage below so the builder never re-fetches them.
RUN npm install -g --ignore-scripts prisma@7.5.0

# Copy pre-built engine binaries to where the global prisma install actually
# looks for them. npm nests @prisma/engines inside prisma's own node_modules
# rather than hoisting it, so both locations are covered.
COPY --from=deps /app/node_modules/@prisma/engines /usr/local/lib/node_modules/prisma/node_modules/@prisma/engines
COPY --from=deps /app/node_modules/@prisma/engines-version /usr/local/lib/node_modules/prisma/node_modules/@prisma/engines-version
COPY --from=deps /app/node_modules/@prisma/engines /usr/local/lib/node_modules/@prisma/engines
COPY --from=deps /app/node_modules/@prisma/engines-version /usr/local/lib/node_modules/@prisma/engines-version

# Symlink global prisma into /app/node_modules so that prisma.config.ts can
# resolve `prisma/config` when prisma runs with CWD=/app at runtime.
RUN mkdir -p /app/node_modules && \
    ln -s /usr/local/lib/node_modules/prisma /app/node_modules/prisma

# Packages in serverExternalPackages are not bundled by Next.js and must be
# present in node_modules at runtime.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@prisma/client-runtime-utils ./node_modules/@prisma/client-runtime-utils
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/iyzipay ./node_modules/iyzipay

# Keep pg-driver packages needed by Next.js standalone runtime.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/postgres ./node_modules/postgres
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/mysql2 ./node_modules/mysql2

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

# ── Stage 1: Dependencies ─────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* ./
COPY prisma ./prisma/
COPY prisma.config.ts ./

# Install all dependencies (dev + prod) for build
RUN npm ci

# Generate Prisma Client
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
COPY --from=deps /app/src/generated ./src/generated

RUN npm run build

# ── Stage 3: Production Runner ────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# su-exec: lightweight setuid/setgid helper (like gosu but for Alpine)
RUN apk add --no-cache su-exec

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/src/generated ./src/generated
COPY --from=deps --chown=nextjs:nodejs /app/prisma ./prisma

# Remove prisma.config.ts that leaked in via the standalone copy.
# It imports "prisma/config" which is unavailable in production.
# prisma migrate deploy uses --schema flag instead.
RUN rm -f prisma.config.ts

# Install prisma CLI globally so it doesn't touch the standalone node_modules
# (which is owned by nextjs:nodejs and has all traced runtime deps).
RUN npm install -g prisma@7.5.0

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

RUN mkdir -p /app/public/uploads /app/public/fotolar /app/public/logolar && \
    chown -R nextjs:nodejs /app/public/uploads /app/public/fotolar /app/public/logolar

# Mark upload directories as volumes for runtime persistence
VOLUME ["/app/public/uploads", "/app/public/fotolar", "/app/public/logolar"]

EXPOSE 3000

# Entrypoint runs as root, fixes bind-mount permissions, then drops to nextjs
ENTRYPOINT ["/entrypoint.sh"]

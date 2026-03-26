# ── Stage 1: Dependencies ─────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
COPY prisma ./prisma/
COPY prisma.config.ts ./

RUN \
  if [ -f pnpm-lock.yaml ]; then \
    corepack enable pnpm && pnpm install --frozen-lockfile; \
  elif [ -f yarn.lock ]; then \
    yarn install --frozen-lockfile; \
  elif [ -f package-lock.json ]; then \
    npm install --frozen-lockfile; \
  else \
    npm install; \
  fi

# Generate Prisma Client
RUN npx prisma generate

# ── Stage 2: Build ────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Prisma generate sonucu oluşan dosyalar .gitignore'da olduğu için
# build context'ten gelmiyor — deps stage'den kopyalıyoruz
COPY --from=deps /app/src/generated ./src/generated

# next.config.ts'de output: "standalone" olmalı (aşağıda ekliyoruz)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Build zamanında JWT_SECRET gerekli (auth.ts module-level olarak getirilir)
ENV JWT_SECRET=sealand-build-placeholder-secret-change-in-production

RUN npm run build

# ── Stage 3: Production Runner ────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Standalone output dosyaları
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Prisma engine dosyaları (runtime için gerekli)
COPY --from=builder /app/src/generated ./src/generated

# Upload klasörü için volume mount noktası
RUN mkdir -p /app/public/uploads && chown nextjs:nodejs /app/public/uploads
RUN mkdir -p /app/public/fotolar && chown nextjs:nodejs /app/public/fotolar
RUN mkdir -p /app/public/logolar && chown nextjs:nodejs /app/public/logolar

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]

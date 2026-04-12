# Super Admin Developer Setup Guide

## Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL reachable by `apps/storefront/prisma/schema.prisma`

## Install

```bash
npm install
```

## Generate Prisma client

```bash
cd apps/storefront
npx prisma generate
```

## Run apps locally

```bash
# storefront gateway + APIs
cd apps/storefront
npm run dev
```

```bash
# super-admin UI
cd apps/super-admin
npm run dev
```

## Important runtime behavior

- `apps/super-admin` never writes directly to DB.
- It forwards authenticated requests to storefront admin APIs.
- Strategic editing routes in legacy storefront `/admin` are redirected to super-admin.

## Verify build

```bash
cd sealand-next
npm run build
```


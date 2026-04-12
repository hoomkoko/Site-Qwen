# Super Admin Environment Variables Guide

## Super-admin gateway resolution order

`apps/super-admin/src/lib/admin-gateway.ts` resolves storefront base URL in this order:

1. `SEALAND_ADMIN_GATEWAY_URL`
2. `STOREFRONT_INTERNAL_URL`
3. `NEXT_PUBLIC_STOREFRONT_URL`
4. fallback: `http://127.0.0.1:3000`

## Required for scheduled release cron

- `CRON_SECRET`
  - Required by `POST /api/cron/catalog-releases`
  - Must be sent as `Authorization: Bearer ${CRON_SECRET}`

## Database/runtime variables

- `DATABASE_URL`
  - Required by Prisma-backed storefront APIs
  - Missing value can surface during build-time data generation paths

## Session/auth cookies

- Shared staff session cookie is managed by `@sealand/auth`.
- Super-admin login uses storefront auth APIs and reuses shared session cookie semantics.


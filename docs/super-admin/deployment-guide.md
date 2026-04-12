# Super Admin Deployment Guide

## Deployment model

- Deploy `apps/storefront` first (gateway + APIs + auth + Prisma runtime).
- Deploy `apps/super-admin` second with gateway URL pointed to deployed storefront.
- Prefer `STOREFRONT_INTERNAL_URL` or `SEALAND_ADMIN_GATEWAY_URL` for server-to-server traffic.

## Build order

1. `npm install`
2. `apps/storefront`: `npx prisma generate`
3. `npm run build`

## Super-admin container target

- Build image:
  - `docker build -f apps/super-admin/Dockerfile -t sealand-super-admin .`
- Runtime port:
  - `3002`
- Required runtime gateway variable:
  - `SEALAND_ADMIN_GATEWAY_URL` or `STOREFRONT_INTERNAL_URL`
- Fallback variable:
  - `NEXT_PUBLIC_STOREFRONT_URL`
- Health endpoint:
  - `GET /api/health`
  - returns `200` only when the super-admin boots successfully and the storefront health endpoint is reachable

## Required checks before production rollout

- super-admin login and role gating works
- `/catalog/tours`, `/catalog/options`, `/merchandising/homepage`, `/governance/releases` load via gateway
- scheduled release executor paths work:
  - admin trigger: `/api/admin/process-catalog-releases`
  - cron trigger: `/api/cron/catalog-releases`
- rollback/apply-version works:
  - `/api/admin/catalog/versions/[versionId]/apply`

## Release safety checklist

- draft changes are persisted as `CatalogEntityVersion` snapshots
- live publish happens only through release actions
- storefront reads published/live rows only
- audit entries are generated for sensitive actions
- super-admin container boots with standalone output and passes `/api/health`

# Super Admin Deployment Guide

## Deployment model

- Deploy `apps/storefront` first (gateway + APIs + auth + Prisma runtime).
- Deploy `apps/super-admin` second with gateway URL pointed to deployed storefront.
- Prefer `STOREFRONT_INTERNAL_URL` or `SEALAND_ADMIN_GATEWAY_URL` for server-to-server traffic.
- In Coolify, keep the build context at the repo root and point the Dockerfile location to `apps/super-admin/Dockerfile`.
- Production deploys are triggered from GitHub Actions workflow `Deploy Production Apps` on every push to `main`.
- Configure the workflow with `COOLIFY_STOREFRONT_*` and `COOLIFY_SUPER_ADMIN_*` secrets, then disable native deploy-on-push in both Coolify apps so GitHub Actions is the single deploy trigger.

## Build order

1. `npm install`
2. `apps/storefront`: `npx prisma generate`
3. `npm run build`

## Super-admin container target

- Build image:
  - `docker build -f apps/super-admin/Dockerfile -t sealand-super-admin .`
- Runtime port:
  - `3002`
- Public origin:
  - set `NEXT_PUBLIC_BASE_URL` to the super-admin domain
- Required runtime gateway variable:
  - `SEALAND_ADMIN_GATEWAY_URL` or `STOREFRONT_INTERNAL_URL`
- Fallback variable:
  - `NEXT_PUBLIC_STOREFRONT_URL`
- Cookie domain:
  - leave `SEALAND_STAFF_COOKIE_DOMAIN` unset when storefront and super-admin use different public hostnames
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
- run smoke verifier:
  - `npm run verify:super-admin-smoke`
  - requires `SUPER_ADMIN_BASE_URL` and `STOREFRONT_BASE_URL`
  - optional auth checks via `SUPER_ADMIN_SMOKE_EMAIL` and `SUPER_ADMIN_SMOKE_PASSWORD`

## Release safety checklist

- draft changes are persisted as `CatalogEntityVersion` snapshots
- live publish happens only through release actions
- storefront reads published/live rows only
- audit entries are generated for sensitive actions
- super-admin container boots with standalone output and passes `/api/health`
- if storefront and super-admin are on sibling DuckDNS domains, browser sessions are separate by design

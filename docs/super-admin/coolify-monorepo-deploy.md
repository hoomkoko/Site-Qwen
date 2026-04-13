# Coolify Monorepo Deploy Routing

This repository uses path-based GitHub Actions deploy routing for production:

- `apps/storefront/**` changes trigger the storefront Coolify application.
- `apps/super-admin/**` changes trigger the super-admin Coolify application.
- shared workspace changes trigger both applications:
  - `packages/**`
  - `package.json`
  - `package-lock.json`
  - `turbo.json`
  - `tsconfig.base.json`

## Required GitHub repository secrets

- `COOLIFY_STOREFRONT_WEBHOOK`
  - Deploy webhook URL from Coolify app `app-sitesealand`
- `COOLIFY_STOREFRONT_TOKEN`
  - Coolify deploy API token for `app-sitesealand`
- `COOLIFY_SUPER_ADMIN_WEBHOOK`
  - Deploy webhook URL from Coolify app `app-sitesealand-admin`
- `COOLIFY_SUPER_ADMIN_TOKEN`
  - Coolify deploy API token for `app-sitesealand-admin`

## Recommended smoke-verification secrets

These power `scripts/super-admin-smoke.mjs` from both deploy workflows:

- `STOREFRONT_PUBLIC_URL`
  - Public storefront origin (for example `https://example-storefront.com`)
- `SUPER_ADMIN_PUBLIC_URL`
  - Public super-admin origin (for example `https://example-super-admin.com`)
- `SUPER_ADMIN_SMOKE_EMAIL`
  - Staff account for authenticated read checks
- `SUPER_ADMIN_SMOKE_PASSWORD`
  - Password for the smoke account
- `SUPER_ADMIN_SMOKE_REQUIRE_AUTH`
  - Set to `true` to fail deployment when authenticated checks cannot run

## Required Coolify setting

- Disable automatic deploy-on-push for both applications.
- Keep Git connected for source and build context, but let GitHub Actions decide when each app should redeploy.

Without disabling push-based deploy inside Coolify, the old behavior can still trigger unwanted deployments.

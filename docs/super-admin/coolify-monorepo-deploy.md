# Coolify Monorepo Deploy Routing

This repository now uses a single GitHub Actions production deploy workflow:

- every push to `main` triggers both Coolify applications
- the workflow name is `Deploy Production Apps`
- storefront and super-admin deploy triggers are evaluated independently, so one missing configuration no longer blocks the other
- smoke verification runs after any GitHub-triggered deploy jobs complete

This removes the old path-based routing behavior that could leave one app stale after a push.

## Required GitHub repository secrets

- `COOLIFY_STOREFRONT_WEBHOOK`
  - Deploy webhook URL from Coolify app `app-sealandtrip`
- `COOLIFY_STOREFRONT_TOKEN`
  - Coolify deploy API token for `app-sealandtrip`
- `COOLIFY_SUPER_ADMIN_WEBHOOK`
  - Deploy webhook URL from Coolify app `app-sealandtrip-admin`
- `COOLIFY_SUPER_ADMIN_TOKEN`
  - Coolify deploy API token for `app-sealandtrip-admin`

The workflow also accepts the same names under GitHub repository `Variables` as a fallback, but `Secrets` remain the recommended place for webhook and token values.

## Recommended smoke-verification secrets

These power `scripts/super-admin-smoke.mjs` from the production deploy workflow:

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
- If `app-sealandtrip` still has native auto deploy enabled while GitHub Actions is also active, storefront will deploy twice for the same push.

Without disabling push-based deploy inside Coolify, the old behavior can still trigger unwanted deployments.

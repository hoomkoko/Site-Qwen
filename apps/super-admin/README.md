# SeaLand Super Admin

This app is the dedicated control-plane surface for SeaLand.

Current deployment shape:

- standalone Next.js output for production container builds
- container target at `apps/super-admin/Dockerfile`
- runtime validation via `apps/super-admin/entrypoint.sh`
- health probe at `GET /api/health`
- gateway dependency resolved from `SEALAND_ADMIN_GATEWAY_URL` or `STOREFRONT_INTERNAL_URL`

Platform goals:

- keep it separate from the customer storefront
- consume shared workspace packages from `packages/*`
- provide a clean starting point for catalog, release, QA, pricing, and governance workflows

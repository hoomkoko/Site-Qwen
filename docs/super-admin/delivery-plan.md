# Super Admin Delivery Plan

## Phase status

1. Repo audit and implementation decision: complete
2. Product architecture and route map: complete
3. Shared foundations and gateway model: complete (current scope)
4. Super-admin shell: complete
5. Tour catalog and editor vertical slice: complete foundation
6. Options studio foundation: complete
7. Media and merchandising versioning extension: complete foundation
8. Release/audit/governance baseline: complete foundation
9. Pricing and availability governance views: complete foundation

## In-progress expansion areas

- Structured QA issue lifecycle persistence (beyond computed feed).
- Release approval data-model hardening (beyond version statuses).
- Channel mapping model and workflow surface.
- Super-admin visual density normalization (reduced oversized shell typography/spacing and calmer panel rhythm in `apps/super-admin/src/app/globals.css`).

## Cutover posture

- Strategic editing in legacy storefront `/admin` for tours/options/homepage/gallery: redirected to super-admin.
- Storefront remains operational surface for day-to-day ops modules.

## Quality gate

- Monorepo build passes after current delivery set.
- New API contracts and super-admin routes compile and ship.

## Verification update (2026-04-12)

- Re-ran `npm run lint`, `npm run typecheck`, and `npm test` from monorepo root.
- Lint now completes with no errors (storefront still has non-blocking warnings).
- Typecheck passes across all workspaces.
- Storefront test suite passes (`7` files, `78` tests).

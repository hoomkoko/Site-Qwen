# SeaLand Platform Monorepo

This repository now uses a workspace layout so the customer-facing storefront and the new super-admin experience can evolve as separate products while still sharing code.

## Apps

- `apps/storefront`: the existing SeaLand Next.js app, including the current `/admin` operator surface
- `apps/super-admin`: the new control-plane app scaffold for catalog, release, and governance workflows

## Packages

- `packages/ui`: shared presentation primitives for internal surfaces
- `packages/auth`: shared staff-surface helpers and auth metadata
- `packages/catalog-types`: shared catalog entity types and constants
- `packages/validation`: shared zod schemas and role/value guards
- `packages/admin-sdk`: shared navigation and API-shape helpers for admin products

## Commands

- `npm run dev:storefront`
- `npm run dev:super-admin`
- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`

The current storefront code was moved into `apps/storefront` as the first workspace app so we can incrementally extract operator-admin responsibilities later.

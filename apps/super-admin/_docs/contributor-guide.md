# Contributor Guide

## Product frame

- Build for SeaLand operators, not for a generic multi-tenant admin.
- If a surface cannot help run bookings, tours, media, homepage, reporting, reviews, or governance today, cut it or move it out of the primary flow.
- Settings is narrow by design: only workspace-wide configuration belongs there.

## Frontend rules

- Prefer Server Components for data loading and client components only for interaction.
- Keep route-level loading, error, empty, and not-found states in place.
- Use `super-admin-route-inventory.ts` as the navigation and role source of truth.
- Reuse shared primitives before inventing one-off controls.
- Keep `.tsx` files under 400 lines and split by workflow seam when a component grows.

## Mutation rules

- Use server actions for meaningful writes.
- Validate payloads with `@sealand/validation` before calling the gateway.
- Revalidate the owning route after success and return stable `{ status, message }` shapes.
- Destructive actions must confirm intent explicitly.

## Quality gates

- `npm run typecheck --workspace=@sealand/super-admin`
- `npm run lint --workspace=@sealand/super-admin`
- `npm run build --workspace=@sealand/super-admin`
- `npm run check:performance-bars --workspace=@sealand/super-admin` after build
- `npm run test --workspace=@sealand/super-admin`
- `npm run test:e2e --workspace=@sealand/super-admin` for smoke and a11y coverage when credentials are available

## Telemetry

- Use `useSuperAdminTelemetry()` for operator actions that matter.
- Every new primary workflow should emit at least one action event on success.
- Avoid logging free-form customer data in telemetry metadata.

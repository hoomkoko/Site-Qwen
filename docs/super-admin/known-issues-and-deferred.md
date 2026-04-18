# Super Admin Known Issues And Deferred Items

## Remaining Deferred Scope

- Full accessibility test pass is still outstanding.
- Full end-to-end suite is still outstanding.

## Current Known Issues

- Category hide/order/media now has a Prisma migration at `apps/storefront/prisma/migrations/20260418122000_add_tour_category_visibility_order_media`. It still needs to be applied in each real environment with `prisma migrate deploy`.
- Staff invite delivery uses a best-effort trigger. In environments without an invite endpoint configured, the workflow falls back to temporary-password handoff instead of email delivery.
- Review saved views currently cover the highest-value moderation presets. They are not yet user-configurable or persisted per operator.

## Hardening Still Recommended

- Expand automated component coverage around homepage block editors, taxonomy forms, and governance actions.
- Add explicit verification for storefront propagation after publish flows.
- Add a tighter operational runbook for preview discrepancies and media-processing failures.

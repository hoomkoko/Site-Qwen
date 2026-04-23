# AGENTS.md

## Scope
This file applies to `apps/storefront/**`.

## Storefront-specific rule
The storefront must reflect the exact product truth configured by admin and shared data contracts.

When changing storefront code:
- preserve trust, clarity, and conversion quality
- do not hardcode behavior that should come from admin-managed data
- do not create display logic that diverges from admin semantics
- keep hierarchy, spacing, and visual polish at a premium standard
- treat product cards, PDPs, listing pages, search, filters, options, and availability as customer-critical UX

## Sync rule
Any change to:
- product structure
- options
- pricing
- discounts
- availability
- media
- badges
- pickup / meeting instructions
must be reviewed against:
- `super-admin/`
- `packages/` where relevant

## Verify for storefront tasks
- mobile, tablet, and desktop behavior
- missing media / partial data fallbacks
- pricing and badge accuracy
- option / availability rendering accuracy
- content alignment with admin-configured fields

# Option Setup Strict GYG Parity Report

## Summary

The option create/edit flow has been reduced to the approved GYG-style flow only:

1. Option setup
2. Meeting point or pickup
3. Availability & Pricing
4. Cut-off

Connectivity settings, shared pickup zones, reusable date/season plans, option presets, global age-range selection, slot templates/overrides, release-window controls, and SeaLand-specific sellable-summary fields are no longer part of the option wizard UI, option validation, create/update payloads, live completion checks, or option save/load normalization.

## What Was Removed

- Removed the Connectivity Settings primary option step from the option section registry and progress flow.
- Removed pickup-zone selectors, pickup-zone save fields, and generated pickup-zone booking questions from option create/edit.
- Removed reusable date plans, season plans, season presets, schedule presets, pricing presets, slot definitions, slot templates, and slot overrides from option create/edit.
- Removed the global option age-range module from the option flow.
- Removed SeaLand-only option merchandising/sellable-summary leftovers:
  - `summaryBullets`
  - `optionType`
  - `premiumFlag`
  - `whoItIsFor`
  - `variantLabel`
  - `differenceFromBase`
  - `merchandisingBadgeOverride`
  - `ctaCopy`
- Removed old guide/language delivery-mode fields from option save/load and completion logic:
  - `languageModes`
  - `guideModeNotes`
  - `guideMaterialLanguages`
  - channel visibility language handling
- Removed release-window and availability-note option fields:
  - `releaseWindowHours`
  - `availabilityNote`
  - slot-level capacity overrides
- Removed legacy option-section aliases for stale removed panels, including `scheduling-date-plans`, `time-slots`, and old pricing-basis setup routes.

## Files Changed

- `apps/super-admin/src/app/(protected)/tours/[tourId]/options/[optionId]/page.tsx`
- `apps/super-admin/src/app/(protected)/tours/[tourId]/options/new/page.tsx`
- `apps/super-admin/src/app/(protected)/tours/actions.ts`
- `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`
- `apps/super-admin/src/components/studio/tour-studio-editor-form.tsx`
- `apps/super-admin/src/lib/availability-rule-engine.ts`
- `apps/super-admin/src/lib/operational-master-data.ts`
- `apps/super-admin/src/lib/option-authoring-normalizers.ts`
- `apps/super-admin/src/lib/option-consistency-checks.ts`
- `apps/super-admin/src/lib/option-content.ts`
- `apps/super-admin/src/lib/option-editor-live-validation.ts`
- `apps/super-admin/src/lib/option-traveler-categories.ts`
- `apps/super-admin/src/lib/super-admin-studio-data.ts`
- `apps/super-admin/src/lib/tour-authoring-field-inventory.ts`
- `apps/super-admin/src/lib/tour-publish-readiness.ts`
- `packages/validation/src/index.ts`
- Related tests under `apps/super-admin/src/**` and `packages/validation/src/__tests__/super-admin-validation.test.ts`

## Pickup-Zone Logic Deleted

Pickup zones were removed from the option flow in:

- Option editor props and render paths.
- Option create/edit page data loading.
- Option create/update form parsing and payload construction.
- Option readiness/completion checks.
- Option publish readiness checks.
- Generated option booking-question logic.
- Operational master-data helpers used by the option flow.
- Validation schema fields for option-level pickup-zone selections.

The remaining pickup-related option behavior is GYG-style pickup coverage only:

- self-arrival vs pickup
- pickup areas entered directly on the option
- pickup timing
- pickup confirmation timing
- usual pickup timing
- transportation
- drop-off

## Presets And Season Plans Deleted

Reusable date plans, season plans, season presets, schedule presets, and pricing presets were removed from:

- Option editor props.
- Option create/edit page loading.
- Option form defaults.
- Option save handlers.
- Option validation snapshots.
- Availability calendar derivation for option flow.
- Option readiness checks.
- Publish readiness checks.
- Option authoring normalization and field inventory.

The GYG-style Availability & Pricing flow now owns scheduling directly through:

- Entry screen
- Schedule
- Pricing Categories
- Capacity
- Price
- Add-ons

## Global Age-Range Logic Deleted

The global age-range module was removed from the option flow and option save/load paths. Option traveler categories now live in `apps/super-admin/src/lib/option-traveler-categories.ts` and are used only by Availability & Pricing.

## Age-Range Confirmation

Age ranges remain only in Availability & Pricing, inside Pricing Categories.

Current option traveler categories are local to option pricing:

- Adult
- Child
- Infant
- Senior
- Youth

No option setup, meeting/pickup, cutoff, preset, schedule, or shared module path now owns age ranges.

## Remaining Mismatches

No remaining mismatches were found in the option create/edit flow.

The repo still contains global settings/control-data schemas and settings pages for pickup zones, reusable date plans, age ranges, and season presets. Those are outside the option wizard path and are no longer wired into option create/edit.

## Verification

- `npm test` in `apps/super-admin`: passed, 21 files / 64 tests.
- `npm run typecheck` in `apps/super-admin`: passed.
- `npm run typecheck` in `packages/validation`: passed.
- `npm test` in `packages/validation`: passed, 13 tests.
- `git diff --check`: passed, with line-ending warnings only.
- Filtered option-flow grep found no remaining references to removed option-flow systems.

# Wizard Extra Sections Cleanup Report

## 1. Summary

Compared the current super-admin product and option wizard implementation against:

- `docs/reference/sealand_gyg_style_tours_options_uiux_spec.md`
- `docs/reference/sealand_super_admin_products_options_final.md`
- `docs/reference/designsystem_super_admin.md`
- `C:\Users\Sealand\Downloads\sealand_single_cleaned_product_option_wizard_spec.md`

The repo copy of `docs/reference/sealand_single_cleaned_product_option_wizard_spec.md` was not present, so the local Downloads copy and the prompt's locked structure were used for that reference.

Classification from Phase 1:

- `remove_now`: global pickup-zone controls inside the option wizard, Connectivity legacy routing/save wiring, cut-off policy/release/admin controls, product edit onboarding strip, onboarding route state, and CSS tied only to that strip.
- `move_outside_wizard`: none moved in this pass. Existing standalone global pickup-zone settings remain outside the wizard.
- `uncertain_keep`: product preview route/dialog and the option drawer shell were kept because they are outside the approved step list but still appear to be current navigation/secondary support surfaces rather than high-confidence obsolete sections.

## 2. Removed Sections

### Shared pickup zones in option logistics

- Where it appeared: `Meeting point or pickup` step in the option wizard.
- Why removed: exposed the old shared/global pickup-zone model inside the main option wizard, conflicting with the approved GYG-style inline pickup area/address flow.
- Files changed: `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`, `apps/super-admin/src/components/studio/option-studio-drawer.tsx`, `apps/super-admin/src/app/(protected)/tours/actions.ts`, `apps/super-admin/src/lib/option-editor-live-validation.ts`, `apps/super-admin/src/lib/option-consistency-checks.ts`.

### Connectivity settings

- Where it appeared: hidden legacy section normalization and option save/load handling.
- Why removed: Connectivity is explicitly removed from the final locked option wizard.
- Files changed: `apps/super-admin/src/lib/option-editor-sections.ts`, `apps/super-admin/src/app/(protected)/tours/actions.ts`.

### Cut-off policy/release/admin extras

- Where it appeared: `Cut-off` step in the option wizard.
- Why removed: the approved step only contains default cut-off, last-minute booking behavior, per-slot cut-off choice, and cut-off notes. Policy, release, stock, reserve-now-pay, cancellation, and override fields were unrelated/admin-heavy extras in this flow.
- Files changed: `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`, `apps/super-admin/src/app/(protected)/tours/actions.ts`, `apps/super-admin/src/lib/option-consistency-checks.ts`, `apps/super-admin/src/lib/option-editor-sections.test.ts`.

### Product edit onboarding strip

- Where it appeared: product edit workspace after creation via onboarding query state.
- Why removed: it was an old guided handoff/workspace strip that inserted non-approved setup steps into the main product wizard route.
- Files changed: `apps/super-admin/src/components/studio/tour-studio-workspace.tsx`, `apps/super-admin/src/app/(protected)/tours/[tourId]/tour-studio-page-content.tsx`, `apps/super-admin/src/lib/tour-studio-workspace-state.ts`, `apps/super-admin/src/app/components.css`.

## 3. Global Pickup-Zone Cleanup

Removed from the option wizard:

- The `Shared pickup zones (optional)` field group.
- The `/settings/pickup-zones` wizard link.
- `pickupZoneSelections` hidden form serialization.
- Pickup-zone props passed into the option editor.
- Pickup-zone live validation counts.
- Pickup-zone save handling from the option wizard payload.

Retained elsewhere:

- Standalone settings and master-data pickup-zone code remains available outside the wizard.
- Existing non-wizard parsing/helpers remain for backwards compatibility and non-wizard data surfaces.

## 4. Connectivity Cleanup

Connectivity is no longer addressable from the option wizard:

- Removed the `connectivity-settings` legacy section alias.
- Removed parsing of `acceptancePosture`, `engineBehavior`, and `internalOperationalSetup`.
- Removed `optionContent.operations.connectivity` from the option wizard payload.

## 5. Validation

Tested:

- `npm.cmd run test --workspace=@sealand/super-admin -- option-editor-live-validation option-editor-sections option-studio-editor-form tour-studio-workspace-state`
- `npm.cmd run build -- --filter=@sealand/super-admin`

Status:

- Targeted super-admin tests passed: 4 files, 14 tests.
- Super-admin production build passed.

Notes:

- The first test attempt inside the sandbox failed with Vite config `spawn EPERM`; it passed after rerunning with approved elevated execution.
- No unresolved build or type errors remain from this cleanup.

## 6. Final Result

The main product wizard now remains on the approved post-entry product sections:

- Main information
- Locations
- Keywords
- Inclusions
- Extra information
- Photos
- Options

The create entry remains limited to product language and product category.

The option wizard now exposes only:

- Option setup
- Meeting point or pickup
- Availability & Pricing
- Cut-off

Connectivity settings and global pickup-zone UX are no longer visible or saved through the main option wizard flow.

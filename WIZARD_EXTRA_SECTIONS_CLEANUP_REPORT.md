# Wizard Extra Sections Cleanup Report

## 1. Summary

Compared the super-admin product and option authoring flows against:

- `docs/reference/sealand_gyg_style_tours_options_uiux_spec.md`
- `docs/reference/sealand_super_admin_products_options_final.md`
- `docs/reference/designsystem_super_admin.md`
- `AGENTS.md`
- `C:\Users\Sealand\Downloads\sealand_single_cleaned_product_option_wizard_spec.md`

The repo copy of `docs/reference/sealand_single_cleaned_product_option_wizard_spec.md` was not present, so the local Downloads copy and the locked step structure from the request were used for that reference.

Phase 1 classification:

- `remove_now`: global pickup-zone controls inside the option wizard, Connectivity save/load wiring, cut-off policy/release/admin extras, old product onboarding state, option drawer/studio shell, product workspace preview/right-rail/tab/section-card shell, drawer-mode action handling, and dead CSS tied only to those removed surfaces.
- `move_outside_wizard`: standalone pickup-zone settings and standalone tour preview remain outside the main wizard. The preview route no longer renders shared pickup-zone details.
- `uncertain_keep`: catalog-level inspector drawers, booking drawers, review drawers, and standalone settings remain because they are not part of the product/option creation wizard.

Removed in this pass:

- Old option drawer primary/secondary edit flow.
- Product workspace header, preview dialog trigger, right rail, tab nav, section-card registry, and preview-first chrome.
- Global pickup-zone UX from the option wizard.
- Connectivity-only wizard behavior.
- Cut-off extras unrelated to the approved cut-off step.
- Old onboarding query state from product edit.
- Dead CSS and deleted tests/modules tied only to removed wizard surfaces.

Preserved:

- Product create entry with only product language and product category.
- Product wizard sections: Main information, Locations, Keywords, Inclusions, Extra information, Photos, Options.
- Option wizard sections: Option setup, Meeting point or pickup, Availability & Pricing, Cut-off.
- Availability & Pricing substeps: Entry screen, Schedule, Pricing Categories, Capacity, Price, Add-ons.
- Standalone operational settings for shared master data outside the wizard.

## 2. Removed Sections

### Option Studio drawer / drawer-mode option editing

- Where it appeared: option creation/editing could still be launched and saved as a drawer/studio experience.
- Why removed: the approved option flow is a primary full-page wizard. Drawer mode created a conflicting secondary edit path and preserved old modal/studio behavior.
- Files changed: `apps/super-admin/src/components/studio/option-studio-drawer.tsx`, `apps/super-admin/src/lib/option-studio-drawer-state.ts`, `apps/super-admin/src/lib/option-studio-drawer-state.test.ts`, `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`, `apps/super-admin/src/app/(protected)/tours/actions.ts`, `apps/super-admin/src/app/components.css`.

### Product workspace chrome and preview-first shell

- Where it appeared: product edit workspace header, preview dialog, right rail, tab navigation, section cards, and workspace state.
- Why removed: these were old workspace/studio surfaces competing with the approved narrow wizard flow.
- Files changed: `apps/super-admin/src/components/studio/tour-studio-workspace.tsx`, `apps/super-admin/src/app/(protected)/tours/[tourId]/tour-studio-page-content.tsx`, `apps/super-admin/src/components/studio/preview-dialog.tsx`, `apps/super-admin/src/components/studio/right-rail.tsx`, `apps/super-admin/src/components/studio/section-card-block.tsx`, `apps/super-admin/src/components/studio/tour-studio-section-cards.ts`, `apps/super-admin/src/components/studio/tour-studio-tab-defs.ts`, `apps/super-admin/src/components/studio/tour-studio-tab-nav.tsx`, `apps/super-admin/src/components/studio/workspace-header.tsx`, `apps/super-admin/src/lib/tour-studio-workspace-state.ts`, `apps/super-admin/src/lib/tour-studio-workspace-state.test.ts`, `apps/super-admin/src/app/components.css`.

### Shared pickup zones in option logistics

- Where it appeared: Meeting point or pickup step and option wizard save/load logic.
- Why removed: it exposed the old shared/global pickup-zone model inside the main option wizard, conflicting with the approved GYG-style inline meeting/pickup branch.
- Files changed: `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`, `apps/super-admin/src/app/(protected)/tours/actions.ts`, `apps/super-admin/src/lib/option-editor-live-validation.ts`, `apps/super-admin/src/lib/option-consistency-checks.ts`, `apps/super-admin/src/app/(protected)/tours/[tourId]/tour-preview-page-content.tsx`.

### Connectivity settings

- Where it appeared: legacy section aliases and option save/load payload handling.
- Why removed: Connectivity is explicitly removed from the final locked option wizard.
- Files changed: `apps/super-admin/src/lib/option-editor-sections.ts`, `apps/super-admin/src/app/(protected)/tours/actions.ts`.

### Cut-off policy/release/admin extras

- Where it appeared: Cut-off step in the option wizard.
- Why removed: the approved cut-off step is limited to booking cut-off behavior, per-slot cut-off choice, and cut-off notes. Policy, release, stock, reserve-now-pay, cancellation, and override controls were admin-heavy extras in this flow.
- Files changed: `apps/super-admin/src/components/studio/option-studio-editor-form.tsx`, `apps/super-admin/src/app/(protected)/tours/actions.ts`, `apps/super-admin/src/lib/option-consistency-checks.ts`, `apps/super-admin/src/lib/option-editor-sections.test.ts`.
- Retained outside the wizard: existing `releaseWindowHours` support remains in the availability rule engine and normalizers so legacy data can still be interpreted, but the wizard no longer renders or saves that field.

### Product edit onboarding strip

- Where it appeared: product edit workspace after creation via onboarding query state.
- Why removed: it inserted a non-approved guided handoff strip into the main product wizard.
- Files changed: `apps/super-admin/src/components/studio/tour-studio-workspace.tsx`, `apps/super-admin/src/app/(protected)/tours/[tourId]/tour-studio-page-content.tsx`, `apps/super-admin/src/lib/tour-studio-workspace-state.ts`, `apps/super-admin/src/app/components.css`.

## 3. Global Pickup-Zone Cleanup

Removed from the option wizard:

- The shared pickup-zone field group.
- The `/settings/pickup-zones` wizard link.
- `pickupZoneSelections` hidden form serialization.
- Pickup-zone props passed into the option editor.
- Pickup-zone live-validation counts.
- Pickup-zone save handling from the option wizard payload.
- Shared pickup-zone display from the standalone tour preview route.

Retained outside the wizard:

- `/settings/pickup-zones` remains as standalone operational master-data management.
- Existing pickup-zone parser/master-data helpers remain for backward compatibility and non-wizard operational surfaces.

## 4. Connectivity Cleanup

Connectivity is no longer addressable from the option wizard:

- Removed the `connectivity-settings` legacy section alias.
- Removed parsing of `acceptancePosture`, `engineBehavior`, and `internalOperationalSetup`.
- Removed `optionContent.operations.connectivity` from the option wizard payload.
- Removed drawer/save context branches that kept old option-editing behavior alive.

## 5. Validation

Validated structurally:

- Product create entry remains limited to language and category.
- Product edit wizard uses only the approved product section list.
- Option create/edit routes use the primary full-page wizard.
- Option progress can only target Option setup, Meeting point or pickup, Availability & Pricing, and Cut-off.
- Availability & Pricing substeps remain Entry screen, Schedule, Pricing Categories, Capacity, Price, and Add-ons.
- No option drawer route/state/component remains in the wizard code.
- No Connectivity wizard section or save/load handler remains.
- No shared pickup-zone controls remain in the main option wizard UX.

Commands run:

- `rg` audits for drawer, Connectivity, pickup-zone, preview-dialog, section-card, tab-nav, and right-rail leftovers.
- `npx.cmd prettier --write ...` on changed cleanup files and this report.
- `npm.cmd run --workspace=@sealand/super-admin test -- option-studio-editor-form option-editor-sections option-editor-live-validation new-product-entry-form` passed: 4 files, 12 tests.
- `npm.cmd run build -- --filter=@sealand/super-admin` passed, including TypeScript and Next.js production build.
- `npx.cmd eslint ...` on the touched cleanup files passed.
- `npm.cmd run --workspace=@sealand/super-admin lint` failed on pre-existing shell hydration lint errors in `notification-center.tsx`, `super-admin-i18n.ts`, `super-admin-nav.tsx`, `super-admin-shell.tsx`, and `theme-toggle.tsx`; these files were outside this cleanup.

Unresolved follow-ups:

- Standalone settings still contains shared pickup-zone administration by design, outside the wizard.
- Catalog/booking/review drawers still exist because they are unrelated to product/option creation.

## 6. Final Result

The main wizard now matches the approved step structure:

- Product create entry: Product language, Product category.
- Product wizard: Main information, Locations, Keywords, Inclusions, Extra information, Photos, Options.
- Option wizard: Option setup, Meeting point or pickup, Availability & Pricing, Cut-off.
- Availability & Pricing: Entry screen, Schedule, Pricing Categories, Capacity, Price, Add-ons.

The previously mixed drawer/workspace/studio authoring shells have been removed from the main product and option creation/editing flow.

# Super Admin Phase Remediation TODO

## Goal

Close all currently partial or missing items across Super Admin phases and keep implementation state explicit.

## Phase 0 - Repo Audit and Decision

- [x] `docs/super-admin/repo-audit.md` exists and is aligned with current architecture.
- [x] `docs/super-admin/implementation-decision.md` exists and reflects the current `apps/super-admin` approach.
- [x] Added post-migration completion criteria to `docs/super-admin/implementation-decision.md`.

## Phase 1 - Architecture and Route Map

- [x] Required route groups exist and are wired in `apps/super-admin/src/app/(protected)`.
- [x] `docs/super-admin/route-map.md`, `page-specs.md`, `domain-model.md`, `api-contracts.md` exist.
- [x] Added route-level acceptance matrix in `docs/super-admin/route-acceptance-matrix.md`.

## Phase 2 - Shared Foundations

- [x] Shared packages in use: `@sealand/ui`, `@sealand/auth`, `@sealand/catalog-types`, `@sealand/validation`, `@sealand/admin-sdk`.
- [x] Super Admin auth + RBAC gating is enforced through protected layout/session checks.
- [x] Validation/schema coverage expanded for option extended metadata (`optionContent`).
- [x] Added validation test coverage for option extended metadata payload handling.

## Phase 3 - Super Admin Shell

- [x] Role-aware nav, command menu, quick actions, environment badge, notification entry, user menu are implemented.
- [x] Shared layout primitives and sticky action bars are in use across major editors.
- [x] Added shell-level keyboard shortcut handling/help in command menu (`Ctrl/Cmd+K`, `/`, `Esc`).

## Phase 4 - Tour Catalog Module

- [x] Saved views + column toggles are implemented.
- [x] Duplicate, archive, unarchive quick actions are implemented.
- [x] Additional optional columns for owner/location/category are now rendered.
- [x] Added multi-select batch status actions from tours table (`archive`, `unarchive`, `mark-draft`, `mark-active`).

## Phase 5 - Tour Editor Studio

- [x] Guided editor foundation implemented with major section coverage.
- [x] Added missing taxonomy depth fields: `travelStyleTags`, `seasonalityTags`, `activityBadges`.
- [x] Added missing media QA fields: `mediaTags`, `mediaQualityNotes`.
- [x] Added booking trust fields: `ticketTypeLabel`, `confirmationLabel`, `accessibilityLabel`.
- [x] Added detailed important/policy/SEO controls:
  - `whatToBring`, `notAllowed`, `notSuitableFor`, `knowBeforeYouGo`, `accessibilityNotes`, `ageRestrictions`, `weatherNotes`
  - `cancellationDetails`, `refundPolicy`, `weatherPolicy`, `childPolicy`, `idDocumentRules`, `safetyNotes`
  - `canonicalSlug`, `ogImage`, `schemaPreview`, `searchSnippet`
- [x] Step-state rail is aligned to all 15 planned Tour Studio sections in shared catalog types + studio step builder.

## Phase 6 - Tour Options Studio

- [x] Option list + dedicated option editor foundations are implemented.
- [x] Option intelligence warnings implemented (default conflicts, missing price/schedule/meeting, duplicate title detection, default diffs).
- [x] Added extended option metadata persistence (`optionContent`) through validation -> super-admin actions -> storefront API snapshot flow.
- [x] Added missing editor sections and fields:
  - Sellable summary (`whoItIsFor`, `durationOverride`, `variantLabel`, `differenceFromBase`, badge override)
  - Add-ons & questions (`optionAddons`, `requiredQuestions`, `conditionalQuestions`, `ctaCopy`)
  - Preview/release metadata (`manualSoldOutOverride`, `stockWarningThreshold`, `releaseNotes`)
  - Policy extras (`ageRestrictionOverride`, `importantNoteOverride`)
- [x] Added option card, booking sidebar, and checkout summary preview renderers in option editor.

## Phase 7 - Media Library

- [x] Media review queue, suitability indicators, duplicate-watch workflow, and upload queue are implemented.
- [x] Added drag-and-drop reorder board with persisted library ordering.
- [x] Added picker modal parity workflow for Tour Studio and Homepage editor payload generation.

## Phase 8 - Homepage / Merchandising

- [x] Homepage draft/live controls, readiness panel, publish + rollback actions, version list implemented.
- [x] Collections and review curation governance surfaces implemented.
- [x] Added explicit similar-experience-rules authoring UI and override controls in homepage draft form.
- [x] Persisted similar-experience-rules through validation -> super-admin action -> storefront admin snapshot/settings.

## Phase 9 - Release, QA, Audit

- [x] Versioning, compare, submit/approve/schedule/publish actions are implemented.
- [x] QA issue reads and status updates are implemented in release/tour/option surfaces.
- [x] Audit page upgraded with additional metrics and target metadata context.
- [x] Added dedicated before/after diff views per audit event and persistent release item.

## Phase 10 - Storefront Integration

- [x] Draft/version/publish pathways are active through admin APIs and release engine foundations.
- [x] Scheduled release foundations exist.
- [x] Added integration verification checklist doc at `docs/super-admin/integration-verification-checklist.md`.

## Verification Checklist

- [x] `npm run lint --workspace @sealand/super-admin`
- [x] `npm run typecheck --workspace @sealand/super-admin`
- [x] `npm run build --workspace @sealand/super-admin`
- [x] `npm run typecheck --workspace @sealand/validation`
- [x] `npm test --workspace @sealand/validation`
- [x] `npm run typecheck --workspace @sealand/storefront`
- [x] `npm run lint --workspace @sealand/storefront` (warnings only)
- [x] `npm run build --workspace @sealand/storefront`

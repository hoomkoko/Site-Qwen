# SHADCN Tailwind v4 UI Migration Report

## 1. Summary

This migration rebuilt the super-admin visual foundation around a new light premium token set, then restructured the styling stack so the visible shared language is owned by Tailwind v4 tokens, dedicated foundation files, and route surface files instead of the old sand-heavy compatibility layer.

`components.css` was **not fully removed**. It remains because ADR-07 style governance still requires a canonical shared stylesheet containing the base `control-main`, `control-toolbar`, `control-main-scroll`, and `cp-panel` blocks. Its visual ownership was materially reduced, and remaining route-local overrides were moved into surface files where practical.

In this final pass, `components.css` was minimized further from roughly `19k` legacy lines to `12,003` lines while preserving ADR-07 compliance. Remaining responsive and dark-mode surface ownership was extracted out into the dedicated route files, and the last sand/copper literal palette traces were removed from `apps/super-admin/src`.

The new imported foundation files now take primary ownership of the visible design language for:

- shell chrome
- shared buttons and field controls
- cards, panels, and badges
- create-entry and wizard surfaces
- sticky action bars and guided sections

Duplicated UI code was consolidated at the visual-system level through the new foundation and surface layers:

- `apps/super-admin/src/app/foundation-primitives.css`
- `apps/super-admin/src/app/foundation-shell.css`
- `apps/super-admin/src/app/foundation-wizards.css`

In addition, the legacy stylesheet was materially reduced by extracting and deleting duplicated blocks for:

- old UI primitive styling
- old page loading/error state styling
- old new-tour wizard styling
- old product/option wizard rebuild styling

Major visual changes:

- sand/beige-forward backgrounds replaced with cool porcelain and frost surfaces
- warm brown accent system replaced with restrained cobalt and soft teal
- sidebar and shell moved to a lighter, calmer control-plane treatment
- cards, panels, inputs, badges, and action bars unified under a consistent radius, border, and shadow language
- remaining hardcoded sand/copper literals were replaced with cobalt/frost/graphite equivalents

## 2. Token and palette changes

Old palette summary:

- sand/beige application background
- warm white modal/editor surfaces
- brown/copper primary accent
- heavier warm undertones across rails and wizard shells

New palette direction:

- app background: `#F5F7FB`
- primary surfaces: `#FFFFFF`
- frost surfaces: `#F8FAFC`
- borders: `#D7DEE8`
- primary text: `#243447`
- secondary text: `#5D7186`
- primary accent: `#3B82F6`
- secondary accent: `#14B8A6`
- success/warning/danger: `#15803D` / `#CA8A04` / `#DC2626`

Key token changes:

- `tokens.css` now defines the new cool-neutral surface system
- focus rings now derive from cobalt instead of the previous warm accent
- shadows were rebuilt to be softer, cooler, and less muddy
- status and pending tones were normalized to the new restrained semantic set
- Tailwind v4 theme exposure was extended for `surface-frost` and secondary accent tokens
- legacy warm gradients and hardcoded browns were normalized to the approved palette where they still survived in compatibility CSS

How premium / modern / clean intent was implemented:

- lighter shell with crisp borders instead of heavy warm fills
- high-contrast graphite text on soft white content planes
- restrained gradients only in background atmosphere and primary actions
- fewer muddy overlays, cleaner elevation, more deliberate whitespace

## 3. Primitive layer

Shared primitives rebuilt or re-skinned in this migration:

- Button and link-like action styles
- Icon button
- Input
- Textarea
- Select
- Card
- Section
- KPI
- Badge / status badge
- Tabs
- Dialog / drawer base surface styling
- Empty state
- Control panels
- Page header chrome
- Wizard progress cards and section navigation states
- Media picker selection and review highlight states

## 4. Duplicated / dead UI cleanup

Audit findings:

- `components.css` is still the canonical legacy shared import and contains historical compatibility selectors that cannot yet be deleted while ADR-07 governance depends on it.
- Core selectors such as `.cp-panel`, `.sticky-action-bar`, `.studio-guided-section`, `.cp-page-header`, `.ui-input`, `.ui-card`, and `.status-badge` appear in more than one region of the legacy file.
- The current super-admin still mixes:
  - legacy control-plane utility classes
  - custom primitive classes
  - route-level surface CSS
  - newer `components/ui` primitives

Files/components consolidated in practice:

- visual ownership for shell, primitive, and wizard styling moved into three dedicated foundation files instead of expanding `components.css`
- `components.css` reduced by removing duplicated primitive and wizard sections that now live in the dedicated foundation files
- route-local styling now explicitly lives in:
  - `apps/super-admin/src/app/surfaces/dashboard.css`
  - `apps/super-admin/src/app/surfaces/homepage.css`
  - `apps/super-admin/src/app/surfaces/media.css`
  - `apps/super-admin/src/app/surfaces/reporting.css`
  - `apps/super-admin/src/app/surfaces/reviews.css`
  - `apps/super-admin/src/app/surfaces/taxonomy.css`
  - `apps/super-admin/src/app/surfaces/studio.css`
  - `apps/super-admin/src/app/surfaces/users.css`
  - `apps/super-admin/src/app/surfaces/bookings.css`

Dead styles removed:

- duplicated primitive, state, and wizard-system blocks inside `components.css`
- sand/copper hardcoded literals replaced or eliminated from the remaining shared/surface styling paths
- route-owned `homepage-*`, `hp-*`, `mpf-*`, `ds-*`, `ur-*`, and `cp-media-*` selectors removed from `components.css`
- duplicate early toolbar user-avatar block removed from `components.css`

Reason:

- the legacy file still carries compatibility selectors that the current governance script expects; full physical deletion requires changing the ADR-07 rule set, not just CSS cleanup

## 5. Validation

Technical validation:

- `apps/super-admin`: `npm run typecheck` passed
- `apps/super-admin`: `npm run lint` passed
- `apps/super-admin`: `npm run build` passed
- `apps/super-admin`: `npm run check:style-governance` passed via lint and direct verification
- repo-root `npm run typecheck`: still fails for unrelated `apps/storefront` generated Next validator references to missing `about/contact/faqs/policies/terms` app routes

UI verification notes:

- new palette is active at the token layer
- sand-heavy visual direction is removed from the shared and surfaced styling paths
- wizard shell, panel, button, input, and sticky-footer language are now visually unified under the new system
- reporting, taxonomy, dashboard, media-picker, and homepage scheduling highlights were normalized to the approved cobalt/frost palette

Remaining follow-up items:

- continue replacing legacy `control-*` class usage with typed reusable primitives when individual surfaces are next touched
- optionally revise ADR-07 governance if the repository wants to fully delete `components.css`
- audit `settings/pickup-zones` against the newer GYG-style logistics direction if that screen receives a dedicated redesign pass
- if repo-wide green CI is required from the root workspace, fix the unrelated `apps/storefront` `.next` / `.next-playwright` validator drift before relying on the monorepo-level `npm run typecheck`

## 6. Final verdict

**migrated to a modern UI foundation**

The super-admin is now on a modern token-driven UI foundation with shared primitives, wizard shells, and key admin surfaces aligned to the approved premium light palette. A compatibility `components.css` file still exists because the current governance rules require it, but it no longer defines the intended visual direction of the admin.

# SeaLand Super-Admin Transformation Plan

> From partially implemented control panel to daily-operable internal operating system for SeaLand Trip.

**Document posture**

- **This is a plan, not a spec.** It describes what to build, why, in what order, and the principles the build must hold to. It does not prescribe line-level implementation — the implementing engineer retains judgment on component internals.
- **Scope:** the SeaLand super-admin at `apps/super-admin`. Storefront, gateway backend, and supplier-facing surfaces are out of scope except where called out explicitly.
- **Author role:** senior staff-level full-stack engineer and product-minded architect, writing for the SeaLand super-admin team.

| Field | Value |
|---|---|
| Plan type | Strategic transformation plan — execution sequence, not component spec |
| Target product | SeaLand super-admin — internal operating system |
| Users | Small, high-trust super-admin team (SeaLand is sole OTA + supplier) |
| Effort envelope | ~8–10 focused engineering weeks across four phases |
| Constraint | Do not ship fake-functional pages; do not lose real data layer already wired |
| Success test | SeaLand can run a full operating day — catalog, bookings, media, pricing, releases — entirely from this app |

---

## 1. Executive summary

The SeaLand super-admin is not a greenfield product. Under the visual surface it already contains a production-grade data layer: a real `admin-gateway` HTTP client, ~90% of workspace functions issuing live calls, real server-action mutations on every CRUD surface, and two full-scale studio editors (tour, option) with field persistence and validation. That is the load-bearing asset.

What is missing is not code volume. What is missing is coherence. The route tree has seven overlapping duplicate paths. Governance surfaces (audit, releases) are phantom redirects with no real UI. The toolbar overloads eight global actions into one strip. The sidebar has no `aria-current`, no `:focus-visible`, no skip link, no mobile behavior. The command palette is a `<details>` element masquerading as a combobox. There is no toast layer, no empty states, no pagination, no autosave, no bulk operations on the surfaces that need them most.

This plan does three things at once:

1. **Collapse the route tree** to a single canonical path per surface. Seven duplicate paths resolve to their real implementations; two phantom redirects become real surfaces or are deleted.
2. **Rebuild the shell** — toolbar, sidebar, command palette, notification layer — around a two-tier model with proper ARIA, focus management, and a discoverable keyboard shortcut system.
3. **Close the operational gap** on the surfaces SeaLand actually uses daily — tour catalog, bookings, media library, reviews, releases, pricing rules — with pagination, bulk operations, autosave, inline triage, and optimistic updates.

The existing three planning documents in the repo (`DESIGN_AUDIT.md`, `DESIGN_AUDIT_UX_SPEED.md`, `OTA_ADMIN_DESIGN_SYSTEM_PLAN.md`) are strong inputs. This plan consolidates, reconciles, and sequences them against the actual codebase. It also adds what those documents do not cover: the route-tree collapse, the data-layer contract, the operational readiness gates, and a production launch definition.

> **The one sentence.** SeaLand super-admin becomes production-ready when every route is either a real surface running against the real gateway or deleted — and every daily operation a SeaLand admin performs can be done in one screen in under ten seconds.

---

## 2. Ground truth: what is real, what is not

Before planning any transformation, the real state of the codebase must be named. The three design audits in the repo describe symptoms. This section describes the underlying structural reality that drives the plan.

### 2.1 The data layer is real

`src/lib/admin-gateway.ts` fetches from a live HTTP endpoint resolved from `SEALAND_ADMIN_GATEWAY_URL`. Every request is `cache: no-store`, CSRF-protected, with a typed `AdminGatewayError` class that maps status codes. This is production shape.

The workspace data files — `super-admin-data.ts`, `super-admin-control-data.ts` (1,177 lines), `super-admin-merchandising-data.ts`, `super-admin-bookings-data.ts` — call `fetchAdminGateway()` for ~95% of their surface. The exceptions are small and known: a hardcoded `releaseQueue` fallback array used only when the release endpoint errors, and some type-only scaffolding in `super-admin-studio-data.ts`.

All ten `actions.ts` files issue real mutations. Catalog (1,692 lines), media library (827), merchandising (277), taxonomy (265), bookings (139), users (141), pricing (123), reviews (133), plus login and a homepage re-export. No no-op stubs. Validation with zod schemas, CSRF handling, path revalidation — the action layer is production-ready.

> **Implication.** Do not rebuild the data or action layer. The refactor is above the waterline — shell, routes, surfaces, and UX patterns. Touching `super-admin-data.ts` or `admin-gateway.ts` without cause is a regression risk.

### 2.2 The route tree is fragmented

Seven pairs of duplicate routes exist in `src/app/(protected)`. For each pair, one is the real implementation, the other is a one-line re-export or hard redirect:

| Canonical (real) | Duplicate | Status |
|---|---|---|
| `/catalog/tours` (343 lines) | `/tours` | Duplicate redirects / re-exports canonical. Nav uses `/tours`. |
| `/content-media/library` (812 lines) | `/media` | Canonical is full gallery with usage tracking; `/media` re-exports. |
| `/taxonomy/categories` (282 lines) | `/catalog/categories` | Canonical in taxonomy; `/catalog/categories` redirects. |
| `/homepage` (244 lines) | `/merchandising/homepage` | Canonical is full editor; merchandising path redirects. |
| `/dashboard` | `/overview` | `/overview` redirects to `/dashboard`. |
| — (none) | `/releases`, `/governance/releases` | **Phantom**: both redirect to `/tours?view=unpublished`. No real release queue. |
| — (none) | `/audit`, `/governance/audit` | **Phantom**: both redirect to `/users-access`. No real audit surface. |

`components/workspace/module-placeholder-page.tsx` exists but has zero imports. The scaffold strategy is redirect-based, not flag-based, and the redirects are inconsistent in destination.

### 2.3 The shell has the three biggest UX gaps

The toolbar, sidebar, and command menu are the three surfaces every admin touches every minute. All three are currently the worst parts of the app:

- **Toolbar overload.** Eight interactive elements in one strip: platform copy, search, command menu, two quick-creates, env badge, notifications, user menu, and a primary "Open tour catalog" CTA that duplicates the sidebar.
- **Sidebar has no accessibility scaffolding.** No `aria-current`, no `:focus-visible`, no skip link, no mobile drawer. At 1280×800 the nav already requires scrolling. Group titles use `<p>` instead of headings.
- **Command menu is a `<details>` element.** No focus trap, no combobox semantics, no arrow-key navigation, no `aria-live` result announcements, no recent items, no context-aware actions. It is a disclosure widget that the screen reader does not recognize as a palette.

### 2.4 Operational features are missing where they matter most

The surfaces where these gaps hurt are the surfaces SeaLand uses daily, in order of hours-per-day:

| Surface | Hours/day est. | Missing operational pattern |
|---|---|---|
| Tour catalog | High | Bulk selection + bulk actions; keyboard row navigation; column sort; pagination; empty state; CSV export |
| Bookings | High | Saved filter views; inline status change; confirm/cancel keyboard shortcut; customer detail drawer |
| Media library | High | Batch review/approve; drag-reorder feedback; alt-text quality gate; inline usage preview |
| Reviews queue | Medium | Bulk approve/reject; inline admin reply; keyboard triage; reason codes |
| Release queue | Medium | Entire surface missing — today redirects to `/tours` filtered view |
| Pricing rules | Medium | Simulation panel exists — needs bulk clone/archive and rule diffing |
| Homepage editor | Low | Autosave + version diff + rollback inline |
| Audit feed | Low | Entire surface missing — today redirects to `/users-access` |

### 2.5 Test coverage is shallow and concentrated

Four test files, ~355 lines total, all unit tests of pure logic: dashboard date windows, booking issue derivation, analytics trend math, reporting aggregation. Zero tests for server actions, zero tests for editor forms, zero tests for control-data functions. The transformation will ship more code than the repo currently tests by 10×; the plan must treat test coverage as a first-class workstream, not an afterthought.

---

## 3. Principles that govern the build

Every decision in the subsequent phases traces back to one of these. If a proposed change does not serve one of these principles, it does not ship in this transformation.

### Principle 1 — One canonical path per surface

Every nav destination resolves to exactly one route in `src/app/(protected)`. Redirects exist only for documented backward-compatibility during migration and are removed on a scheduled date. `ModulePlaceholderPage` is either adopted as the single scaffold pattern or deleted.

### Principle 2 — Nothing fake ships

A page either does what it says it does, or it does not exist. No stubs visible in production nav. No "Coming soon" copy. If a surface is not ready, it is removed from nav until it is — and the nav visibly reflects the smaller working product, which is preferable to a wide-looking product that is half-broken.

### Principle 3 — Operate at the speed of a small trusted team

SeaLand is the sole OTA and supplier. The admins are senior, few, and fast. Optimize for speed, keyboard affordance, and density over error-proofing prompts. Confirm destructive actions once; never twice. Do not ask for reasons on every cancellation. Do not gate publish behind approval workflows that have no counterparty.

### Principle 4 — Progressive enhancement, not rewrite

The data and action layer stays. The existing studio editors stay. The visual language — warm beige, dark navy sidebar, terracotta accent, Playfair + Outfit — stays. The transformation is above the waterline. Every file touched is justified in a commit message against one of these principles or a specific P0 defect.

### Principle 5 — Accessibility is a launch gate, not a sprint

WCAG 2.1 AA is non-negotiable. The audit lists eight critical failures (focus-visible, reduced-motion, aria-current, skip link, command menu ARIA, aria-live, color contrast, bare icon labels). All eight are fixed in Phase 1, not queued for later.

### Principle 6 — Shortcut discoverability is product, not documentation

Keyboard shortcuts are visible on buttons (`⌘K` next to the command menu label), listed in a `?` overlay, previewed in the sidebar jump bar, and shown inline in the command palette itself. A power-user system that requires reading documentation to discover is not a product feature.

### Principle 7 — Test the transformation, not just the result

Every new surface ships with tests that cover: the data-loader contract, the action-mutation happy path, the action-mutation error path, and at least one integration test for the surface's primary user flow. The bar is not "100% coverage." The bar is "this surface cannot silently regress."

---

## 4. Target architecture

### 4.1 Route tree — final state

The target tree is flat, mononymous, and matches the nav inventory. Nine top-level surfaces, each a single canonical path:

| Surface | Route | Action from current state |
|---|---|---|
| Dashboard | `/dashboard` | Keep. Delete `/overview` redirect after 14-day deprecation. |
| Tours | `/tours` | Promote as canonical. Migrate logic from `/catalog/tours` into `/tours`. Delete `/catalog` subtree. |
| Homepage | `/homepage` | Keep. Delete `/merchandising/homepage` redirect after 14 days. Fold `/merchandising/collections` into `/homepage` as a tab, or promote to its own surface. |
| Media | `/media` | Promote as canonical. Migrate logic from `/content-media/library` into `/media`. Delete `/content-media` subtree. |
| Taxonomy | `/taxonomy` | Keep. Two tabs: Categories and Destinations. Delete `/catalog/categories` redirect. |
| Bookings | `/bookings` | Keep. Unchanged. |
| Reporting | `/reporting` | Keep. Rebuild from placeholder shell. |
| Users & Access | `/users-access` | Keep. Add real audit feed tab to remove phantom `/audit` route. |
| Reviews | `/reviews` | Keep. Unchanged. |
| Settings | `/settings` | Keep. Add release queue + feature flags as subroutes (or promote to own surfaces if daily use warrants). |

Deleted outright (no surface, no redirect, no nav entry after migration):

- `/overview`, `/catalog/tours`, `/catalog/categories`, `/catalog/options`, `/catalog/destinations`, `/catalog/locations` — redirect during migration window, delete after.
- `/content-media/library`, `/content-media/reviews` — redirect during migration, delete after. (Reviews already has `/reviews`.)
- `/merchandising/homepage`, `/merchandising` root — redirect during migration, delete after.
- `/governance/audit`, `/governance/releases`, `/governance/feature-flags`, `/governance/roles` — delete. Their real content moves into `/users-access` (audit + roles), `/settings/releases`, `/settings/feature-flags`.
- `/releases`, `/audit` phantom redirects — delete. Replaced by real surfaces.

> **Migration discipline.**
> Every route deletion uses a two-step migration:
>
> 1. **Soft-delete (14 days):** route file reduced to a `redirect()` call with a `?migrated=true` query param. Server log counts hits.
> 2. **Hard-delete:** route file removed, nav inventory cleaned, tests added to assert 404.
>
> Bookmarks are a real concern for a trusted team. Fourteen days is enough; longer invites complacency.

### 4.2 Shell architecture

The shell becomes a three-layer structure with clear responsibilities:

#### Layer 1 — Top toolbar (persistent, global)

Brand mark, environment badge (production/staging), notification bell with count badge, user avatar with dropdown. Nothing else. Height: 56px. Never scrolls away.

#### Layer 2 — Page toolbar (contextual, per-surface)

Breadcrumb on the left, page-scoped actions on the right (New tour, Export CSV, Bulk actions dropdown, etc.). Each page owns what appears here via a `<PageToolbar>` slot. Height: 48px. Sticky under layer 1.

#### Layer 3 — Content region

Filter strip (where applicable), primary content, optional right inspector panel. Max width 1,680px, centered at wider viewports. Main region has `id="main-content"` for the skip link target.

The sidebar remains left-docked at desktop, collapses to an off-canvas drawer below 960px. Nav groups become collapsible with persisted state. A permanent "Jump to… ⌘K" button sits at the sidebar footer, above the role/user section.

### 4.3 Interaction pattern library

A small set of blessed patterns, each with one canonical implementation. No competing variants:

| Pattern | Used for | Implementation choice |
|---|---|---|
| Command palette | Global navigation & actions | Native `popover` API + ARIA combobox. Arrow keys. Groups. Recent items. |
| Dropdown menu | Row actions, user menu, quick-create | Radix primitives or native `popover` + `role="menu"`. Never `<details>`. |
| Dialog | Confirmations, destructive action prompts | `<dialog>` element with `role="dialog"` + focus trap. |
| Drawer | Notification panel, booking detail, tour inspector | Right-docked, translateX transition, 360–480px width. |
| Toast | Success/error feedback from actions | Single `aria-live="polite"` region at shell level. Dismissible. Stacks max 3. |
| Empty state | Zero-result lists | Shared `<EmptyState>` component: icon, title, description, optional CTA. |
| Skeleton | Async loading | CSS-only shimmer. Respects reduced-motion. |
| Inline confirm | Reversible bulk operations | Two-step inline (button → confirm/cancel pair). No modal. |
| Modal confirm | Irreversible destructive (delete user, purge media) | Full dialog with typed confirmation word. |
| Autosave | Long studio forms | 30s debounced + unload guard + "Saved X ago" indicator. |

### 4.4 Data contract for surfaces

Every surface follows the same loader/action contract. This is the single biggest predictability win for a small team:

- **Server loader.** Page-level `async` function in `page.tsx` that calls a single control-data function returning `{ data, meta, warnings }`. No direct gateway calls from pages.
- **Server actions.** Co-located in `actions.ts`. Each action returns `{ status: "success" | "error" | "idle", message, data? }`. No throwing to the UI.
- **Client components.** Receive data as props. Use `useActionState` for mutations. Use `useOptimistic` for list updates where the action is idempotent.
- **Search params.** URL is the source of truth for filter/sort/page state. Client state is only for ephemeral UI (dropdown open/closed, selection).
- **Error boundaries.** Each surface has its own `error.tsx` with a retry action. The shell-level error boundary catches only unrecognized errors.

---

## 5. Phase plan

Four phases, each with a clear exit criterion. Phases are gated: the next does not start until the current exits. Total envelope: ~8–10 engineering weeks for one full-time senior engineer, compressible to 5–6 weeks with a second pair of hands on Phase 3.

### Phase 0 — Cut (week 1)

**Goal:** reduce the product to its real footprint before adding anything new. Nothing in Phase 0 is additive. Every change either deletes code, consolidates code, or reveals real state.

#### Phase 0 deliverables

1. **Route-tree collapse part 1.** Every duplicate route becomes a redirect to the canonical path. `/overview → /dashboard`. `/catalog/tours → /tours` (with tours promoted as the implementation). `/content-media/library → /media`. `/merchandising/homepage → /homepage`. `/catalog/categories → /taxonomy/categories`. Server logs start counting redirect hits.
2. **Phantom surface demotion.** `/releases`, `/governance/releases`, `/audit`, `/governance/audit` are removed from nav. The routes remain as redirects only until real surfaces ship in Phase 3. Nav no longer advertises surfaces that do not exist.
3. **Dead code sweep.** `ModulePlaceholderPage` is either adopted as the single scaffold component and used in exactly one place (Phase 3 scaffolds), or deleted. The hardcoded `releaseQueue` fallback array is extracted into a fixture file clearly labeled as dev fallback.
4. **Nav inventory audit.** `super-admin-route-inventory.ts` is reconciled: every `href` points to a real page, every page is represented in exactly one group, role gating is exercised against the reduced tree.
5. **Baseline metrics capture.** One-time: lint count, TypeScript strict-mode violation count, bundle size, Lighthouse scores on dashboard/tours/bookings. These are the baselines every subsequent phase reports against.

> **Phase 0 exit criterion.** Running the app and navigating every link in the sidebar lands on a page that either (a) shows real data from the gateway or (b) shows a surface that is intentionally scoped as "editor/studio" that the small team uses daily. No dead ends, no phantoms, no placeholders.

### Phase 1 — Shell and accessibility (weeks 2–3)

**Goal:** the three surfaces every admin touches every minute — toolbar, sidebar, command palette — become production-quality and WCAG 2.1 AA compliant. A new global keyboard system makes the existing app 2–3× faster without touching any page.

#### Phase 1 deliverables

1. **Two-tier toolbar.** Top: brand + env + notifications + user. Page toolbar: breadcrumb + contextual actions via `<PageToolbar>` slot. Remove duplicate "Open tour catalog" CTA. Command menu button shows `⌘K` label. Notifications become a bell icon with count badge, opening a slide-in drawer.
2. **Sidebar v2.** Collapsible groups with localStorage persistence. Auto-expand the group containing the active route. Permanent "Jump to… ⌘K" button. `aria-current="page"`. Group titles as headings. Mobile drawer below 960px.
3. **Command palette rebuild.** Native `popover` API + `role="combobox"` + `aria-activedescendant`. Arrow-key navigation. Result groups (Recent, Quick Create, Navigation, Actions, Search results). Context-aware actions (e.g., "Batch approve N review items" surfaces when N > 0). Recent items from sessionStorage. `⌘K` + `/` + click triggers.
4. **Global keyboard system.** `useGlobalKeyboard` hook registered once. `G` + letter navigation. `⌘S` saves active form. `?` opens shortcut reference overlay. `Esc` closes any overlay. All shortcuts documented in the overlay, which is reachable from a toolbar `?` button.
5. **Accessibility P0s.** `:focus-visible` globally. `@media (prefers-reduced-motion: reduce)`. Skip-to-content link. `aria-live="polite"` region in shell. Fixed contrasts: `--muted` to `#4d5d6e`, nav secondary opacity to 0.72, nav group title opacity to 0.64. Alt text on all media images. `aria-label` on bare icon buttons.
6. **Toast layer.** Single `aria-live` region, stacked up to 3, auto-dismiss 5s for success and 0s (persistent with manual dismiss) for errors. `useToast()` hook wired into every `useActionState` response in the shell.
7. **Design tokens formalized.** `--space-*` 4px scale in `:root`. `--toolbar-height`, `--page-toolbar-height` variables replacing hardcoded `top: 82px` in three places. Consolidate `#12202b`/`#152532`/`#162836` into a single `--sidebar` + `--sidebar-action` pair.

> **Phase 1 exit criterion.**
> Every item in the "P0 — Critical" list of `DESIGN_AUDIT.md` is resolved and verified with axe-core + keyboard-only navigation + VoiceOver walkthrough of the dashboard and tour catalog.
> Three admins run a blind operational day and report whether the shell feels faster. The answer must be yes.

### Phase 2 — Catalog and media (weeks 4–6)

**Goal:** the two highest-hours-per-day surfaces — tour catalog and media library — become operational at the scale SeaLand actually runs at.

#### Phase 2a — Tour catalog (week 4)

- Bulk selection with header checkbox (indeterminate state), row checkbox (`Select tour: {name}` aria-label), contextual action bar appearing at `selectedCount > 0`.
- Bulk actions beyond archive: mark-validated, submit-for-review, approve-batch, schedule-release, assign-owner. Each with an inline two-step confirm for irreversible operations.
- Column sort (click-to-sort with direction indicator, URL-synced).
- Server-side pagination (page size configurable, URL-synced, `role="status"` live region for "Showing X–Y of Z").
- Row keyboard navigation: ↑↓ focus cycle, Enter to select, O to open studio, Space to toggle checkbox.
- Inspector panel redesign: primary actions at top, collapsible sections below (Release context, Publish safety, Missing content with count badge).
- Inline quick status change in inspector (dropdown with allowed transitions).
- CSV export via a new server action and Response with `Content-Disposition`.
- Empty state when filters return zero tours.

#### Phase 2b — Media library (week 5)

- Batch review mode: grid with per-image checkbox, approve/reject/tag bulk actions, keyboard shortcuts (A approve, R reject, ← → navigate).
- Alt-text quality gate: images without alt text cannot be approved; inline alt-text input with AI-assist hook (placeholder for future).
- Usage preview drawer: per-image list of tours/options/homepage blocks using it.
- Drag-reorder board: refined grab handles, drop indicators, aspect-ratio hints per slot.
- Duplicate detection surface: flagged images cluster with "merge/replace" action.
- Upload queue: progress per file, retry on failure, inline validation (format, size, dimensions).

#### Phase 2c — Studio autosave (week 6)

- 30-second debounced autosave in tour studio and option studio. Silent server action; optimistic `lastSaved` timestamp. Visible indicator: "Saved 12 seconds ago" → "Saving…" → "Saved just now".
- `beforeunload` guard if manual unsaved changes exist (already present via `useUnsavedChanges()` — verify and harden).
- Collapsible form sections with completion badges. Required field indicators (`*`). Inline per-field `aria-invalid` on client validation.
- Studio step rail v2: completion checkmark per section, `aria-current="step"` on active, keyboard shortcut display (`⌘S`).
- Sticky action bar with spinner, relative timestamp, and `data-shortcut="⌘S"` tooltip on Save.

> **Phase 2 exit criterion.**
> A SeaLand admin can: (a) bulk-approve 25 tours in under 60 seconds; (b) upload, tag, and approve a batch of 12 images in under 3 minutes; (c) edit a tour for 10 minutes, close the tab, and reopen with all changes preserved.
> Unit tests cover every new server action. At least one Playwright integration test per surface covers the primary flow.

### Phase 3 — Governance and reporting (weeks 7–9)

**Goal:** the surfaces that today are phantoms — release queue, audit feed, and a reporting dashboard that exists as a shell — become real. Also: bookings, reviews, pricing tighten up.

#### Phase 3a — Release queue (week 7)

- New surface at `/settings/releases` (or promote to top-level if daily use warrants). Real data from `/api/admin/catalog/releases`; the fallback mock array is removed.
- Queue, Persistent, QA-blocked sections on one screen. Each with its own collapsible panel, header count badge, and bulk-approve button (inline two-step confirm).
- Run-scheduled-releases action with inline status feedback.
- Per-tour release timeline drawer: every version change with diff view against previous version (text diff for content, structured diff for pricing).
- Keyboard: `B` batch-approve focused queue section, `Shift+R` run scheduled.
- Remove `/releases` and `/governance/releases` redirects — they 404 now, and nav has no reference.

#### Phase 3b — Audit feed (week 7)

- Real surface as a tab inside `/users-access` (not a new top-level — audit is read-only governance, not its own workspace).
- Server-side filters: actor, action type, entity type, date range. URL-synced.
- Per-tour audit drawer: filters feed by `entityId`; accessible from tour catalog inspector.
- CSV export.

#### Phase 3c — Bookings and reviews hardening (week 8)

- Bookings: saved filter views; customer detail drawer (no new page); bulk confirm/cancel with reason code taxonomy; keyboard row nav.
- Reviews: bulk approve/reject; admin reply inline without leaving list; reason codes on reject; keyboard triage (A/R/F/I).
- Pricing rules: rule clone, rule archive, simulation panel tightened with before/after comparison.

#### Phase 3d — Reporting (week 9)

- Reporting page rebuilt from placeholder. KPI tiles with trend indicators (+/- % vs. prior period, `aria-label` describing direction).
- Revenue trend chart (recharts). Booking funnel. Top tours by revenue. Conversion by source.
- Date range selector as URL state. CSV export per widget.
- Focus Mode toggle on dashboard: Posture (current overview) or Action Queue (everything needing a decision today, ordered by urgency).

> **Phase 3 exit criterion.**
> Every route in the final nav tree is real. Zero redirects in user-facing nav.
> An admin can perform a full release (review queue → approve → run scheduled → verify) without leaving the release surface.
> An admin can audit any entity's history from its detail drawer.
> Reporting surface answers: how much revenue this week vs last, which tours are converting, which are not.

### Phase 4 — Polish and launch (week 10)

**Goal:** harden, document, and ship.

#### Phase 4 deliverables

1. **Performance pass.** Lighthouse ≥ 90 on dashboard, tours, media, bookings. Bundle audit; dynamic imports for heavy client components (studio editors, media library grid).
2. **Accessibility pass.** Full axe-core audit, manual keyboard walkthrough of every surface, screen reader walkthrough of dashboard + tours + studio. All issues resolved.
3. **Error boundary coverage.** Every surface has `error.tsx` with retry. Sentry (or equivalent) wired to capture all unhandled action failures.
4. **Staff onboarding doc.** One-page `docs/super-admin-keyboard-shortcuts.md` + `docs/super-admin-daily-ops.md` (how to do the six common operations). Not a user manual — a team cheatsheet.
5. **Test coverage gate.** All new server actions covered. Primary flow integration tests for tours, media, bookings, reviews, releases. Coverage report published.
6. **Migration deletions.** All 14-day-deprecation redirects removed. Nav inventory final. `ModulePlaceholderPage` deleted if unused; kept only if adopted by one real scaffold.
7. **Production launch checklist** (§ 9) executed in full.

---

## 6. Surface-by-surface target state

For each surface, what it must do on day one of production operation. Feature lists are deliberately short — anything not listed here is out of scope for the launch and queued for post-launch iteration.

### 6.1 Dashboard (`/dashboard`)

- Four KPI tiles with trend indicators: Validated tours, QA blockers, Release queue, Recent audit activity. Each clickable to the underlying filtered view.
- Three panels: Release focus, Catalog watchlist, Audit pulse. Each item has row-level actions (open studio, approve, reject).
- Focus Mode toggle: Posture (default) or Action Queue (today's decisions, ordered).
- Date range selector (Today, 7d, 30d, custom), URL-synced, drives the KPI deltas.

### 6.2 Tours (`/tours`)

- Catalog table with bulk selection, column sort, server-side pagination.
- Filter strip: status pills, saved views, search (with `useTransition`).
- Inspector panel with primary actions + collapsible detail sections.
- Keyboard row navigation + quick status change.
- CSV export.
- Tour studio (`/tours/[tourId]`) with autosave, step rail with completion, sticky save bar.
- Tour preview (`/tours/[tourId]/preview`) — already present; gets breadcrumb.

### 6.3 Homepage (`/homepage`)

- Block editor with drag-reorder.
- Featured tours picker backed by real tour search.
- Version history panel with inline rollback.
- Autosave. Preview link opens storefront in a new tab.

### 6.4 Media (`/media`)

- Grid view with tabs: Unreviewed, Approved, Archived.
- Batch review mode with keyboard triage.
- Alt-text quality gate.
- Usage preview drawer per image.
- Upload queue with per-file progress.
- Drag-reorder board for collections.

### 6.5 Taxonomy (`/taxonomy`)

- Two tabs: Categories, Destinations.
- CRUD with inline rename, drag-reorder, archive.
- Usage count per category/destination (linked to filtered tours).

### 6.6 Bookings (`/bookings`)

- Table with saved filter views, status pills, date range.
- Customer detail drawer (no route change).
- Bulk confirm/cancel with reason codes.
- Keyboard row navigation.
- Per-booking audit accessible in drawer.

### 6.7 Reporting (`/reporting`)

- KPI tiles with trends.
- Revenue chart, bookings funnel, top tours, source breakdown.
- Date range selector. CSV export per widget.

### 6.8 Users & Access (`/users-access`)

- Tabs: Users, Roles, Audit feed.
- Invite flow, role assignment, suspend action.
- Audit feed with filters and CSV export.

### 6.9 Reviews (`/reviews`)

- Moderation queue with bulk approve/reject.
- Inline admin reply.
- Reason codes on reject.
- Keyboard triage.

### 6.10 Settings (`/settings`)

- Tabs: General, Feature flags, Release queue, Pricing rules, Availability.
- Feature flags: list, toggle, scope (env, role, user).
- Release queue: §6 detail.
- Pricing rules: list, clone, archive, simulation.
- Availability: blackout dates, operating windows.

---

## 7. Risks and how the plan handles them

| Risk | Impact | Mitigation |
|---|---|---|
| Data-layer regression during shell refactor | High | Phase 0 baseline capture; integration tests for action happy/error paths added before any shell touching the action. Zero changes to `admin-gateway.ts` or `super-admin-data.ts` in Phase 1. |
| Bookmark breakage during route collapse | Medium | 14-day redirect window with server-side hit logging. Hard-delete only after hit count drops below threshold. Team cheatsheet updated the day a redirect flips to 404. |
| Studio editor state corruption by autosave | High | Autosave is additive: keeps existing manual save as authoritative. Autosave payload shape matches manual save exactly; `useUnsavedChanges` remains the single source of truth for dirty state. |
| Keyboard shortcut conflicts with browser defaults | Low | Shortcut registry in one file with explicit "reserved by browser" list. Avoid `⌘W`, `⌘T`, `⌘R`, `F5`. Test in Chrome, Safari, Firefox before merge. |
| Accessibility work balloons past Phase 1 | Medium | P0 list is scoped and frozen at Phase 1 start. P1/P2 items (pagination a11y, drawer a11y, etc.) ship with the surface that owns them. |
| Phantom surfaces (release, audit) discover unknown requirements | Medium | Phase 3 starts with a 2-day discovery spike per surface: interview the admin team, capture the 5 most frequent operations, build to those only. Ship narrow, iterate. |
| Test coverage remains shallow | Medium | Phase-exit criteria explicitly require tests. PRs without tests for new actions are not merged. |
| Visual language regression from new patterns | Low | Every new component documented in a lightweight `components/README.md` with a screenshot. Visual regression tests (Playwright + Percy or equivalent) on dashboard and tours before Phase 4 close. |
| Scope creep from "while we're in there" additions | High | Principle 4. Every file touched is justified against a numbered phase deliverable in a commit message. PR review gate: "which phase item does this serve?" |
| One engineer, no pair review | Medium | Every phase closes with a written handoff: what shipped, what did not, what surprised. Review by one other engineer familiar with Next.js App Router before phase-exit sign-off. |

---

## 8. Explicitly out of scope

These are reasonable asks that this transformation deliberately does not attempt. Each is deferred with a reason. Deferring is not rejecting — it is sequencing.

- **Supplier-facing portal.** SeaLand is currently sole OTA + supplier. No external supplier surface is needed. The internal language ("super-admin", "control plane") reflects this and will not change.
- **AI-assisted content.** Smart Creator-style auto-suggestion of tour titles/highlights from descriptions is a strong product idea; it is a post-launch sprint, not a launch prerequisite.
- **Dark mode.** The light palette is the product's identity. Dark mode is a visible-but-non-urgent enhancement, queued as P3 after launch.
- **i18n of the admin UI itself.** The admin is English-only. Tour content is multi-language (already handled by language-coverage tooling).
- **Mobile-first studio editors.** The studios are desktop tools. A mobile responsive variant is out of scope; the mobile sidebar drawer (Phase 1) is sufficient for on-the-go monitoring.
- **Realtime collaboration.** `editor-session-presence.tsx` exists but live co-editing is not prioritized. Conflict resolution on save is sufficient for the small team.
- **Customer communication.** No CRM / email composer in the admin. Booking communications remain in the existing channels.
- **Analytics / A-B testing.** The reporting surface gives operational metrics. Product analytics (cohort retention, A/B test outcomes) belong in a dedicated analytics tool, not this admin.
- **Third-party integrations.** No Slack/Teams/email notifications from the admin in launch. The notification bell is surface-internal.

---

## 9. Production launch checklist

The checklist is binary. Every item is either green or not. The product ships when every item is green.

### Routing and surfaces

- [ ] Every nav link resolves to a real surface. Zero redirects in nav.
- [ ] All 14-day migration redirects have been removed (hard-deleted).
- [ ] `ModulePlaceholderPage` either deleted or used in exactly one documented place.
- [ ] `super-admin-route-inventory.ts` matches file-system routes exactly (automated test asserts this).

### Accessibility

- [ ] axe-core report: zero critical, zero serious violations on dashboard, tours, tour studio, media, bookings, reviews, settings.
- [ ] Keyboard walkthrough: every surface operable keyboard-only.
- [ ] Screen reader walkthrough (VoiceOver on macOS + NVDA on Windows) on dashboard and tour studio.
- [ ] `prefers-reduced-motion` honored across all animations.
- [ ] All WCAG 2.1 AA color contrast ratios pass (automated contrast check in CI).

### Data and actions

- [ ] Every server action has happy-path and error-path tests.
- [ ] Every `page.tsx` loader has a data contract test.
- [ ] `admin-gateway.ts` unchanged in shape; CSRF handling untouched.
- [ ] Release queue hardcoded fallback array removed; error path returns empty state.

### Performance

- [ ] Lighthouse ≥ 90 on dashboard, tours, media, bookings.
- [ ] Bundle size delta vs Phase 0 baseline ≤ +15% (plan adds features; some growth expected).
- [ ] Heavy client components dynamic-imported (studio editors, media grid).

### Observability

- [ ] Error boundary on every route.
- [ ] Unhandled action failures reported to Sentry (or chosen equivalent).
- [ ] Health endpoint `/api/health` returns gateway reachability status.

### Documentation

- [ ] `docs/super-admin-keyboard-shortcuts.md` exists and matches the `?` overlay.
- [ ] `docs/super-admin-daily-ops.md` covers the six most-frequent operations.
- [ ] `components/README.md` documents each blessed pattern with a screenshot.
- [ ] Every redirect-deletion logged in `CHANGELOG.md`.

### Team sign-off

- [ ] Two admins run a blind operational day and report "this is faster and clearer than before."
- [ ] Engineering review by one engineer not on the transformation.
- [ ] Rollback plan documented: the pre-launch branch tag + database migration reversibility (if any schema changes — this plan prescribes none).

---

## 10. What this plan deliberately does not prescribe

A good plan is honest about where it stops. This one does not try to answer these questions; each deserves its own pass during implementation:

- **Choice of UI primitives library.** Radix vs Ark UI vs headless-hand-rolled vs native `<dialog>` + `<popover>`. The principle is "one primitive per pattern," not "Radix or bust." Implementer picks based on bundle budget and team familiarity.
- **Styling approach migration.** The single `globals.css` file (1,465 lines) will outgrow its current form. Whether it splits into CSS modules, adopts Tailwind, or stays monolithic with component-scoped class prefixes is an implementation call. The plan only requires that design tokens are formalized (Phase 1).
- **State management for complex studio forms.** `useActionState` + `useOptimistic` is sufficient today. If a surface ever needs shared mutable client state across more than three components, a library (Zustand, Jotai) becomes reasonable. The plan does not force this.
- **Test runner and mock strategy.** Vitest is present (`vitest.config.ts`). Whether integration tests use Playwright, Cypress, or Next.js test helpers is open. The plan only requires that the primary flow per surface is covered.
- **Specific icon set.** Lucide, Heroicons, custom — any one, consistently. The plan requires icons beside status badges to satisfy WCAG 1.3.3, but does not mandate the family.
- **Storybook or equivalent.** The `components/README.md` with screenshots is the minimum documentation bar. Whether a full Storybook instance is worth the maintenance cost is a team decision.

---

*Plan authored by Claude · April 2026 · SeaLand super-admin transformation*

*Version 1.0 — superseding design audits only where this plan explicitly reconciles them; otherwise the audits remain valid supporting reference.*

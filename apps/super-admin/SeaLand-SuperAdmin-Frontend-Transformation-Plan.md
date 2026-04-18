# SeaLand Super-Admin — Frontend Transformation Plan

**Author:** Senior Staff Engineer / Product-Minded Architect
**Scope:** `super-admin` Next.js application (web design + frontend implementation)
**Goal:** Transform the current super-admin app from a partially-built, inconsistently-styled set of "fake-functional" surfaces into a coherent **internal operating system** that SeaLand staff actually run the business on every day.
**Date:** 2026-04-18

---

## 0. Executive Summary

The super-admin app is a Next.js 16 / React 19 application organized around ten functional surfaces (Dashboard, Tours, Homepage, Media, Taxonomy, Bookings, Reporting, Users & Roles, Reviews, Settings) plus a few legacy mirror routes (`catalog/`, `content-media/`, `merchandising/`, `pricing-inventory/`). The plumbing is largely there: a route inventory with role-based access, a command menu with shortcuts, studio editors for tours/options/homepage, and a workspace-level component set.

The product, however, is **not yet operational**. Page-to-page UX is inconsistent, several routes are placeholders or duplicated, the design language is unfinished, and core daily workflows (intake a booking issue, edit a tour, push a homepage change, moderate a review, invite a user) are not yet first-class. The single 47k-line `(protected)/page.tsx` and 64k-line `tour-studio-workspace.tsx` are signals of accumulated drift that is now blocking velocity.

This plan does four things:

1. Audits every surface, component, and library file with a pragmatic "keep / rebuild / kill" verdict.
2. Defines the target operating model — what SeaLand actually does daily, and what the product must therefore be.
3. Specifies a design language, component library, and architectural baseline that scales.
4. Sequences the work in four delivery phases, each shippable on its own and each unblocking the next.

The objective is **not** to preserve the current pages. It is to deliver a tool that SeaLand staff prefer to whatever they were using before — fast, predictable, accessible, and built around real workflows.

---

## 1. Audit of Current State

### 1.1 Tech Stack & Foundation

| Area | Current state | Verdict |
|---|---|---|
| Framework | Next.js 16.2.3 (App Router) | Keep — modern, RSC-friendly. |
| React | 19.2.3 | Keep — leverage `useTransition`, server actions, `<form action>` properly. |
| Styling | A 317 KB `globals.css` with no Tailwind/PostCSS pipeline visible in `package.json` | **Rebuild** — single global CSS file is unmaintainable. Move to Tailwind v4 + CSS variables for tokens. |
| UI primitives | Internal `@sealand/ui` workspace package | Keep, but extend with a documented primitives layer (Button, Input, Select, Dialog, DropdownMenu, Tooltip, Tabs, Toast, Drawer, DataTable). |
| State | Local component state + Server Actions via `admin-gateway.ts` | Keep server-action-first; add a thin client cache layer (SWR or React Query) only where optimistic UI requires it. |
| Auth | `@sealand/auth` + `super-admin-auth.ts` + `middleware.ts` | Keep, audit role normalization (legacy `LEGACY_ROLE_MAP` still active — clean up after migration). |
| Tests | Vitest, scattered `*.test.ts` next to logic | Keep; expand. No component tests exist yet. |
| Hooks | A single `use-unsaved-changes-guard.ts` | Expand into a small, owned `hooks/` library. |
| Build | Custom `prepare-static-assets.mjs` + standalone start | Keep; document. |

### 1.2 Surface-by-Surface Inventory

Routes are derived from `src/components/shell/super-admin-route-inventory.ts` and verified against `src/app/(protected)/`.

| # | Surface | Route(s) | Current state | Operational utility | Verdict |
|---|---|---|---|---|---|
| 1 | **Dashboard** | `/dashboard` and an oversized `(protected)/page.tsx` (~47 KB) | Multiple competing dashboard implementations; "page.tsx" at the root has grown into a god-component. | High — first screen of every shift. | **Rebuild.** Treat as a true operations console driven by real signals (pending bookings, pending reviews, low inventory, broken links). Delete root `page.tsx` after migrating its content. |
| 2 | **Tours** | `/tours`, `/tours/new`, `/tours/[tourId]` | Tour studio workspace is feature-rich (64k file) but monolithic; list view is functional but visually inconsistent. | Critical — tour CRUD is the catalog backbone. | **Refactor.** Decompose `tour-studio-workspace.tsx` into a clear shell + tabbed sections. Keep core data flow. |
| 3 | **Homepage** | `/homepage` | Homepage editor + release panel exist; some controls feel "demo-only". | High — marketing-driven changes happen weekly. | **Refactor + add publishing workflow.** Section ordering, scheduled publishes, draft/preview parity. |
| 4 | **Media Library** | `/media` | `media-library-workspace.tsx` (22k) plus batch review, reorder board, upload queue, parity modal. Most complete surface. | Critical — every tour and homepage change touches media. | **Keep & polish.** Apply new design tokens; unify with picker field used in studios. |
| 5 | **Taxonomy** | `/taxonomy`, `/taxonomy/categories`, `/taxonomy/destinations` | Three pages; index is a hub, children manage entities. | Medium — used during seasonal expansion. | **Refactor.** Consolidate into a single split-pane "Taxonomy" surface with two object types. Drop the `/taxonomy` index hub. |
| 6 | **Bookings** | `/bookings`, `/bookings/[bookingId]` | List + detail. Has `super-admin-bookings-data.ts` (29k) and tests. | Critical — daily ops core loop. | **Rebuild list, keep detail logic.** Convert list to a true work queue with saved views, bulk actions, SLAs. |
| 7 | **Reporting** | `/reporting` | A single page backed by `super-admin-reporting-data.ts` (~4k) with tests. | Medium-high — weekly business review. | **Refactor.** Move from generic charts to opinionated "Operating Review" sections (revenue, conversion, top tours, refunds, support load). |
| 8 | **Users & Roles** | `/users-access` | Has table + utility lib + tests. Functional baseline. | Medium — used at onboarding/offboarding. | **Polish.** Add invitation flow, audit log tab, role explainers. |
| 9 | **Reviews** | `/reviews` | Reviews queue (15k) is in good shape. | High — moderation runs daily. | **Keep.** Re-skin to the new design language. |
| 10 | **Settings** | `/settings` | Skeleton. | Low-medium — quarterly. | **Refactor.** Build out as a proper "Workspace Settings" surface (org info, integrations, feature flags, branding, notifications). |
| L1 | `catalog/` | placeholder | None today. | Operational duplication of `tours/`. | **Kill.** Remove from routing; redirect to `/tours`. |
| L2 | `content-media/` | placeholder | None today. | Duplicate of `media/`. | **Kill.** Redirect to `/media`. |
| L3 | `merchandising/` | placeholder | None today. | Duplicate of `homepage/`. | **Kill.** Redirect to `/homepage`. |
| L4 | `pricing-inventory/` | placeholder | None today. | Belongs *inside* tour detail. | **Kill at top level.** Move into the Tour Studio "Pricing" tab. |

### 1.3 Component Inventory

`src/components/shell/`
- `super-admin-shell.tsx` (16k) — top-level chrome; needs decomposition into `<AppHeader>`, `<AppSidebar>`, `<AppMain>`, `<NotificationBell>`, `<UserMenu>`.
- `super-admin-nav.tsx` (6.5k) — solid; convert into `<Sidebar>` primitive.
- `super-admin-command-menu.tsx` (8.7k) — keep, extend with action commands (not just navigation).
- `super-admin-route-inventory.ts` — keep; promote to single source of truth for sitemap, role gating, breadcrumbs, and shortcuts.
- `super-admin-i18n.ts` — keep small; expand only when copy review demands it.
- `status-badge.tsx` — promote into the primitives layer as `<Badge>` with variants.

`src/components/studio/` (editors)
- `tour-studio-workspace.tsx` (64k), `tour-studio-editor-form.tsx` (59k), `option-studio-editor-form.tsx` (48k), `homepage-control-form.tsx` (45k) — all monolithic. **Decompose** by concern (overview, schedule, pricing, media, SEO, publish) before any redesign.
- `editor-session-presence.tsx`, `homepage-release-panel.tsx`, `studio-submit-button.tsx` — keep, integrate into new tabbed editor shell.

`src/components/workspace/` (shared editor-side components)
- A grab-bag of 28 components that mix UI primitives (`drawer.tsx`, `toast.tsx`, `tag-chip-input.tsx`, `timezone-select.tsx`) with feature components (`reviews-queue.tsx`, `media-library-workspace.tsx`, `users-access-table.tsx`).
- **Reorganize** into `components/ui/` (primitives), `components/forms/` (form fields), `components/data/` (table, filters, queue), `components/feature/<surface>/` (queue and workspace components owned by a surface).

### 1.4 Library / Data Layer

- `admin-gateway.ts` (5k) — central server-action wrapper. Keep, harden error model.
- Per-surface data files: `super-admin-{bookings,reporting,merchandising,studio,users-access-utils,control,dashboard-logic,analytics,data}-…ts`. Sizes range up to **47 KB** (`super-admin-studio-data.ts`) and **37 KB** (`super-admin-control-data.ts`).
- These files mix **pure logic** (great), **DTO shaping** (great), and **fixture data** (acceptable for now). Tests exist for analytics, bookings, dashboard-logic, reporting, users-access — strong baseline.
- **Verdict:** keep the architecture (logic-in-lib, UI thin), but split files >15 KB along feature seams once their owning UI is stable.

### 1.5 Cross-Cutting Inconsistencies (Observed)

1. **Three "shell" feels.** Studio surfaces, list surfaces, and the dashboard each style padding, headers, and density differently.
2. **No design tokens.** Colors, spacing, radii, shadows are inlined; the 317 KB `globals.css` is the symptom.
3. **Duplicate routes** (`catalog/`, `content-media/`, `merchandising/`) confuse the sitemap and dilute analytics.
4. **God-pages.** A 47 KB `page.tsx` and 64 KB workspace make code review and design changes risky.
5. **Empty states are inconsistent or missing.** Several lists render an empty `<div>` when there's no data.
6. **Role gating is centralized, but no per-page guard component** — surfaces rely on the consumer to call `canAccessSurface`. Easy to forget.
7. **Navigation breadcrumbs** are hard-coded in the shell (`BREADCRUMB_LABELS`), duplicating the route inventory.
8. **Toasts vs. inline errors vs. drawer messages** — three notification mechanisms. Need one.
9. **No documented loading/error/empty patterns** at the route level; `error.tsx` exists once.
10. **Accessibility:** unverified. No focus-visible audit, no ARIA on the command menu shown in the snippet, no skip-link.

---

## 2. Target State Vision

### 2.1 The Operating Model — What SeaLand Does Daily

A super-admin tool earns its keep by removing friction from the actual jobs of the staff. Based on the surfaces present and the role taxonomy (`super_admin`, `catalog_manager`, `media_manager`, `booking_operations`, `finance_reporting`, `support_content`), the daily jobs cluster into five workflows:

1. **Run the day** (booking_operations, support_content, super_admin). Open the app, see what needs attention in the next two hours: incomplete bookings, refund requests, customer messages, low-inventory tours. Resolve, escalate, or schedule.
2. **Move the catalog forward** (catalog_manager, super_admin). Edit a tour, add an option, fix a price, attach media, publish. Should be doable without leaving the studio shell.
3. **Curate the storefront** (catalog_manager, super_admin). Reorder homepage sections, swap hero, schedule a campaign, preview parity (desktop / mobile / locale).
4. **Govern content quality** (media_manager, support_content, super_admin). Moderate reviews, batch-review uploaded media, fix taxonomy gaps, retire stale assets.
5. **Read the business** (finance_reporting, super_admin). Weekly: net revenue, refund rate, top tours, conversion funnel, traffic mix. Monthly: anomaly review and exports.

Everything in the product should serve one of these five jobs. Anything that doesn't is a candidate to remove.

### 2.2 UX Principles

The product follows five principles, in priority order. When they conflict, earlier wins.

1. **Operational clarity first.** A staff member should be able to answer "what do I do next?" within five seconds of opening any surface. Status, counts, and the first action are above the fold.
2. **Predictable structure.** Every list page has the same anatomy: filters, saved views, table, bulk actions, empty state. Every editor has the same anatomy: tabbed sections, dirty-state header, save / publish, change history.
3. **Keyboard parity.** Every action invokable by mouse is invokable by keyboard. Command palette (`⌘K`) is the universal shortcut. `g + <letter>` for navigation is already in place — preserve and document.
4. **No surprise destructive actions.** Destructive operations require explicit confirmation, surface their blast radius, and are reversible where possible.
5. **Honest density.** Internal tools should be denser than marketing sites. We optimize for information per pixel without crowding controls; touch targets stay AA-compliant on the supported breakpoints.

### 2.3 Design Language

Defined in this plan; ratified in code via tokens. No more inline styling.

**Tokens (CSS variables, themed via `data-theme`)**
- **Color:** semantic only. `--color-bg`, `--color-surface`, `--color-surface-raised`, `--color-border`, `--color-border-strong`, `--color-text`, `--color-text-muted`, `--color-text-subtle`, `--color-accent`, `--color-accent-on`, plus status: `--color-success`, `--color-warning`, `--color-danger`, `--color-info` and their `-bg` companions. Brand palette derives from SeaLand's existing accent (deep teal) with a neutral cool-grey scale.
- **Typography:** Inter (system fallback). Type scale limited to: 12 (caption), 13 (body-sm), 14 (body), 16 (subhead), 20 (h3), 24 (h2), 32 (h1, dashboard only). Numeric tabular variant for tables.
- **Spacing:** 4 px grid. Tokens: `--space-1` … `--space-10` mapping to 4/8/12/16/20/24/32/40/48/64.
- **Radius:** `--radius-sm` 4, `--radius-md` 8, `--radius-lg` 12. No 16+ except for marketing media.
- **Shadow:** three levels (`--shadow-sm`, `--shadow-md`, `--shadow-pop`). Avoid heavy shadows in dense tables.
- **Motion:** durations 80/120/200 ms; easings `--ease-out` and `--ease-emphasized`. All motion respects `prefers-reduced-motion`.
- **Breakpoints:** `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536. Internal tool optimized for `lg`+; usable on `md`; read-only on `sm`.

**Themes:** light is default; dark theme uses the same tokens with re-mapped values. No hard-coded colors anywhere outside the token file.

### 2.4 Information Architecture

Final sitemap (placeholder routes removed):

```
/                       redirect to /dashboard
/dashboard              Operations overview
/tours                  Tour list
  /tours/new            New tour wizard
  /tours/[id]           Tour studio (tabs: Overview, Pricing, Schedule, Media, SEO, Publish)
/homepage               Homepage editor (sections, hero, releases)
/media                  Media library (browse, batch-review, upload queue)
/taxonomy               Categories + Destinations split view
/bookings               Booking work queue
  /bookings/[id]        Booking detail
/reviews                Review moderation queue
/reporting              Operating review dashboards
/users-access           Users, roles, invitations, audit log (tabs)
/settings               Workspace settings (tabs)

REDIRECTS:
/catalog/*           -> /tours
/content-media/*     -> /media
/merchandising/*     -> /homepage
/pricing-inventory/* -> /tours (pricing tab anchor)
```

### 2.5 Technical Guidelines

- **Rendering:** Server Components by default. Client only for interactivity (forms, tables with client-side filters, command menu).
- **Data:** Server Actions through `admin-gateway.ts` for all mutations; pages receive typed DTOs.
- **State:** local first; lift to URL search-params for filter/sort/view state (so saved views and shareable links work for free); cache on client only when optimistic UI requires.
- **Forms:** uncontrolled-by-default with the React 19 `<form action>` pattern; controlled inputs only where needed (combobox, repeater, drag-drop).
- **Validation:** shared Zod schemas in `@sealand/validation` at the boundary; field-level errors surfaced inline; form-level errors at top of form.
- **Errors:** every route owns an `error.tsx` and `not-found.tsx`. Server-action errors return `{ ok: false, code, message }` and never throw across the boundary.
- **Loading:** every route owns a `loading.tsx` with skeletons that match the final layout (no spinners in dense tables).
- **Performance budgets:** initial JS per route < 180 KB gzipped, LCP < 2.0 s on Wi-Fi, INP < 200 ms.
- **Testing:** Vitest for logic; Playwright for one happy-path per surface (added in Phase 3).
- **Accessibility:** WCAG 2.1 AA non-negotiable; AAA for color where feasible.
- **i18n:** keep `super-admin-i18n.ts` pattern; resolve copy through a single helper so we can swap to ICU later.
- **File hygiene:** no `.tsx` file > 400 lines; no `.ts` lib file > 600 lines without a documented exception.

---

## 3. Transformation Strategy

### 3.1 Prioritization

Score = Operational impact (1–5) × Frequency (1–5) ÷ Complexity (1–5). Top of list ships first.

| Surface | Impact | Frequency | Complexity | Score | Phase |
|---|---|---|---|---|---|
| Design system + shell | 5 | 5 | 3 | **8.3** | 1 |
| Bookings work queue | 5 | 5 | 3 | **8.3** | 2 |
| Dashboard | 5 | 5 | 4 | **6.3** | 1–2 |
| Tour Studio decomposition | 5 | 4 | 5 | **4.0** | 2–3 |
| Homepage editor | 4 | 3 | 3 | **4.0** | 3 |
| Media Library polish | 4 | 5 | 2 | **10.0** | 1 (polish-only pass) |
| Reviews queue re-skin | 4 | 4 | 2 | **8.0** | 1 |
| Reporting | 4 | 2 | 3 | **2.7** | 3 |
| Users & Access polish | 3 | 2 | 2 | **3.0** | 2 |
| Settings build-out | 2 | 1 | 3 | **0.7** | 4 |
| Taxonomy consolidation | 3 | 2 | 2 | **3.0** | 3 |

### 3.2 Phased Plan

**Phase 1 — Foundation (≈ 2 weeks).** Land the design system, app shell, and primitives so every later phase composes from the same parts.
- Tokens + Tailwind v4 set-up; replace global CSS file.
- Promote `Button`, `Input`, `Select`, `Checkbox`, `Badge`, `Tabs`, `Tooltip`, `Toast`, `Drawer`, `Dialog`, `DropdownMenu`, `EmptyState`, `Skeleton` into `@sealand/ui` (or `components/ui/` if package work is out of scope).
- Refactor `super-admin-shell.tsx` into `<AppHeader>`, `<AppSidebar>`, `<AppMain>`, `<CommandMenu>`, `<NotificationCenter>`.
- Drive breadcrumbs and nav from `super-admin-route-inventory.ts` (single source of truth).
- Add `RoleGate` server component to enforce `canAccessSurface` per page.
- Add per-route `loading.tsx`, `error.tsx`, `not-found.tsx`.
- Apply the new shell to two existing surfaces as proof: **Reviews** (re-skin only) and **Media Library** (polish only).
- Delete placeholder routes and add redirects.

**Phase 2 — Daily operations (≈ 3 weeks).** Make the app usable for the daily run-the-day workflows.
- **Dashboard:** rebuild as an operations console — "Needs attention" panel (pending bookings, refunds, reviews, low inventory), "Today" panel (departures, arrivals, support load), "This week" trend strip, and a four-tile quick-launch to the most-used actions. Decommission root `(protected)/page.tsx`.
- **Bookings:** rebuild list as a `<DataTable>` with saved views, server-driven filters, bulk actions, SLA badges. Keep `bookings-data.ts` logic; replace the UI.
- **Users & Access:** convert to tabbed surface (Members, Invitations, Roles, Audit). Add invitation flow; reuse existing utils + tests.

**Phase 3 — Catalog & content (≈ 4 weeks).**
- **Tour Studio:** decompose the workspace into a tabbed editor (`Overview`, `Pricing`, `Schedule`, `Media`, `Options`, `SEO`, `Publish`). Each tab is its own file ≤ 400 lines; shared dirty-state header lives in the shell. Move price/inventory controls here (kills `pricing-inventory/`).
- **Homepage Editor:** sections list with drag-reorder, hero block configurator, scheduled releases, side-by-side preview (desktop / mobile / locale).
- **Taxonomy:** single split-pane page with two object types (Categories, Destinations); shared CRUD form pattern.
- **Reporting:** opinionated "Operating Review" — Revenue, Bookings, Conversion, Refunds, Support; export buttons per panel.

**Phase 4 — Polish & extend (≈ 2 weeks).**
- **Settings:** Workspace, Branding, Integrations, Feature Flags, Notifications.
- Telemetry: page-view + action events to `super-admin-analytics.ts`; route-level performance.
- Playwright smoke tests for one happy path per surface.
- Accessibility audit pass with `axe-core` and keyboard-only walkthrough for every primary action.
- Documentation: contributor guide, component cookbook in `/_docs/`.

### 3.3 Migration & Replacement Strategy

- **Strangler-fig at the page level.** Build the new page next to the old (`page.tsx` → `page.next.tsx` is not necessary because the old root `(protected)/page.tsx` will be deleted as soon as `/dashboard` is the canonical home and `(protected)/layout.tsx` redirects `'/'` to `/dashboard`).
- **Branch by component.** Within decomposed monoliths, ship sub-components behind a feature flag in `super-admin-control-data.ts` — flip per-surface once parity is verified.
- **Tests as the safety net.** Every refactor of a `lib/*-data.ts` file must keep its test green; new logic ships with tests in the same commit.
- **Routing redirects** for the four legacy paths (`catalog`, `content-media`, `merchandising`, `pricing-inventory`) live in `next.config.ts` so old bookmarks don't 404.

### 3.4 Architectural Decisions (ADR-style summary)

| ID | Decision | Why |
|---|---|---|
| ADR-01 | Tailwind v4 + CSS variables for tokens | Replaces the 317 KB monolithic global CSS; matches React 19 + RSC story; tokens give us themability and dark mode for free. |
| ADR-02 | Server Components by default; Client only at the leaf | Fewer hydration costs; simpler data flow; encourages thin client components. |
| ADR-03 | URL is the source of truth for filter/sort/view state | Shareable, refresh-safe, works with saved views without new state infra. |
| ADR-04 | Single sitemap (`super-admin-route-inventory.ts`) drives nav, breadcrumbs, command palette, role gates | One source of truth eliminates the duplicate `BREADCRUMB_LABELS` and per-page guard drift. |
| ADR-05 | Server actions return discriminated unions, never throw across the boundary | Predictable error UI; avoids the toast-vs-inline-vs-drawer mess. |
| ADR-06 | No `.tsx` > 400 lines, no `.ts` > 600 lines unless documented | Hard line against the god-component pattern that already cost us. |
| ADR-07 | Component categorization: `ui/` `forms/` `data/` `feature/<surface>/` `shell/` | Clear ownership boundaries; replaces the current `workspace/` grab-bag. |
| ADR-08 | Optimistic UI only when needed | Keeps complexity in check; defaults to server round-trip for correctness. |

---

## 4. Component Design & UI/UX Implementation Plan

### 4.1 Foundation Component Library

Each component lives in `components/ui/`, has a Storybook-equivalent example file in `_docs/`, ships with a basic Vitest render test, and exposes only the props it actually needs.

**Primitives**
- `Button` — variants: `primary | secondary | ghost | danger | link`; sizes: `sm | md | lg`; supports `loading`, `iconLeft`, `iconRight`.
- `IconButton` — square, square-rounded, AA-sized.
- `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`, `Combobox`, `DatePicker`, `DateRangePicker`, `TimeSlotPicker` (extends `time-slot-list.tsx`), `TimezoneSelect` (replaces `timezone-select.tsx`), `LanguagePicker` (consolidates language components).
- `Badge` — replaces `status-badge.tsx`; variants `neutral | info | success | warning | danger | accent`; supports `dot`, `count`, `pulse`.
- `Tabs`, `SegmentedControl`, `Breadcrumbs`, `Pagination`.
- `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`.
- `Dialog`, `AlertDialog` (destructive confirm), `Drawer` (replaces `workspace/drawer.tsx`), `Sheet`.
- `Toast` (replaces both `toast.tsx` and `toast-notification.tsx`; one provider).
- `Skeleton`, `EmptyState`, `ErrorState`, `Card`, `Section`, `Stat`, `KPI`, `Sparkline`.

**Data**
- `DataTable` — server-driven (URL state), column resize/reorder, sticky header, row selection, bulk actions slot, density toggle, saved-view selector.
- `FilterBar` — composable: text search, multi-select, date range, status; serializes to URL.
- `WorkQueue` — opinionated `DataTable` for moderation/triage with SLA badge and primary action per row (used by Bookings, Reviews).
- `KanbanBoard` — minimal; for media reorder and homepage section ordering.
- `DiffView` — wrap `lib/diff-view.ts`; used in publish flows and audit log.

**Forms**
- `Form`, `FormField`, `FormLabel`, `FormHint`, `FormError` — consistent layout and errors.
- `RepeaterField` — replaces `inline-repeater-table.tsx`.
- `TagChipInput` — promoted from `workspace/tag-chip-input.tsx`.
- `MediaPickerField` — promoted from `media-picker-field.tsx`; documented as the only way to pick media.
- `OperatingWindowBuilder` — promoted from workspace; standardized.
- `DayOfWeekSelector`, `BlackoutDateRangeList` — promoted as form fields.

**Shell**
- `AppShell` (composes the four below).
- `AppHeader` — logo, global search/command menu, notifications, user menu.
- `AppSidebar` — primary nav from route inventory, collapsible, persisted in `localStorage`.
- `AppMain` — page header (breadcrumb, title, primary action slot), content slot, sticky footer slot for unsaved-changes bar.
- `CommandMenu` — keep `super-admin-command-menu.tsx` API; extend with action commands ("Create tour", "Invite user", "Open booking #…").
- `NotificationCenter` — drawer; severity-grouped; mark-read.
- `RoleGate` — server component; calls `canAccessSurface` and renders `<NotAuthorized />` otherwise.

### 4.2 Page Anatomy Standards

Two universal layouts. Every page is one of these (with documented exceptions for the editors).

**A. List / Queue surface** — Bookings, Tours, Reviews, Media, Users, Taxonomy entities

```
AppShell
└─ AppMain
   ├─ PageHeader (Breadcrumbs, Title, Subtitle, [Primary action])
   ├─ FilterBar (saved views ⇄ filters ⇄ density toggle)
   ├─ DataTable / WorkQueue (bulk-action slot above selection)
   └─ Pagination
```

**B. Editor surface** — Tour Studio, Option Studio, Homepage Editor, Settings

```
AppShell
└─ AppMain
   ├─ EditorHeader (Breadcrumbs, Title, Status pill, [Save / Publish])
   ├─ Tabs (sections)
   │  └─ Section content (Form, Preview, History)
   └─ UnsavedChangesBar (sticky footer; appears when dirty)
```

### 4.3 Key User Flow Wireframes (textual)

Each flow lists the screens, primary controls, and success signal.

**Flow 1 — Triage a stuck booking (booking_operations).**
1. Land on `/dashboard`. "Needs attention" panel shows `Bookings: 4 incomplete`. Click count.
2. `/bookings?view=needs-attention`. WorkQueue rows show booking ref, customer, age, SLA pill, primary action ("Resolve").
3. Click row → `/bookings/[id]`. Tabs: Summary, Customer, Payments, Communications, Audit. Primary action `Resolve` opens `AlertDialog` with reason picker; on confirm, server action returns success, toast confirms, queue auto-advances to next item.
   - **Success signal:** zero items in queue.

**Flow 2 — Edit and publish a tour (catalog_manager).**
1. `/tours`. Filter by Status: Draft. Click a row.
2. `/tours/[id]` opens on Overview tab. Edit fields. `UnsavedChangesBar` appears.
3. Switch to Pricing tab; `useUnsavedChangesGuard` warns if leaving with dirty state; user saves draft.
4. Publish tab shows DiffView vs. live. Click `Publish` → AlertDialog with summary of changes. Confirm.
   - **Success signal:** Status pill flips to "Published"; toast with link to public URL.

**Flow 3 — Curate the homepage for a campaign (catalog_manager).**
1. `/homepage`. Sections panel on left, preview on right (desktop / mobile / locale toggle in header).
2. Drag a section to reorder. Edit hero block in side drawer.
3. Schedule release: pick datetime, locales, click `Schedule`.
   - **Success signal:** release card moves to "Scheduled" with countdown.

**Flow 4 — Moderate today's reviews (support_content).**
1. `/dashboard`. "Needs attention" → "Reviews: 12 pending". Click.
2. `/reviews?status=pending`. Queue with single keyboard navigation: `J`/`K` next/prev, `A` approve, `R` reject (with reason), `H` hide, `?` for help overlay.
   - **Success signal:** queue empty, toast count.

**Flow 5 — Invite a colleague (super_admin).**
1. Command menu `⌘K` → "Invite user".
2. Dialog: email, role (with explainer per role), message. Submit.
   - **Success signal:** user appears under Invitations tab as "Pending".

### 4.4 Interaction Patterns

- **Loading:** skeletons that match the destination layout; never spinners inside list rows. Server actions show inline loading on the triggering button only.
- **Empty:** every list has an `<EmptyState>` with cause + primary action ("No bookings match these filters — clear filters" / "Add your first tour").
- **Errors:** inline at field, summary at top of form, route-level via `error.tsx`. Server-action failures → toast + inline message; never silent.
- **Dirty state:** `UnsavedChangesBar` is the only allowed pattern; `useUnsavedChangesGuard` blocks navigation.
- **Destructive confirmation:** `AlertDialog` always; type-to-confirm for irreversible operations (delete tour, remove user, purge media).
- **Optimistic updates:** allowed only for inexpensive reorders (homepage sections, media library order).
- **Keyboard:** every primary action has a shortcut; documented in command menu and `?` help overlay.
- **Tooltips:** for icon-only buttons and any control whose label is truncated.

### 4.5 Accessibility Strategy

- **WCAG 2.1 AA** target; AAA color contrast where token system allows.
- **Linting:** `eslint-plugin-jsx-a11y` enabled; CI fails on errors.
- **Runtime:** axe-core in dev; route-level `axe.run()` in Playwright smoke tests.
- **Focus:** visible focus ring (token `--ring`), trapped in dialogs/drawers, restored on close. Skip-link from header to main.
- **Semantics:** semantic HTML (`<nav>`, `<main>`, `<button>`); ARIA only where semantics fall short.
- **Keyboard:** every interactive element reachable; menu/popover/dialog use roving tabindex / arrow-key navigation per WAI-ARIA Authoring Practices.
- **Motion:** `prefers-reduced-motion` honored in all animation; no parallax, no autoplay.
- **Color:** no information conveyed by color alone — pair with icon, text, or pattern.
- **Forms:** every input has a programmatic label; errors associated via `aria-describedby`; required fields marked in text, not asterisks alone.
- **Tables:** `<th scope>` set; complex tables get a caption; pagination announced via `aria-live`.

### 4.6 Performance & Quality Bars

- **Bundle:** initial JS per route < 180 KB gzipped; share primitives via the `@sealand/ui` workspace.
- **LCP** < 2.0 s on Wi-Fi; **INP** < 200 ms on the dashboard and queue surfaces.
- **CLS** < 0.05; skeletons reserve layout.
- **Hydration cost:** client components mounted only where interactivity is required. Server-render lists by default.
- **Image:** Next.js `<Image>` with explicit dimensions; media library thumbnails served at right size.

---

## 5. Risks, Mitigations, and Out-of-Scope

### 5.1 Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Decomposing tour-studio breaks active flows | Med | High | Strangler-fig per tab, behind a flag; keep monolith available until parity is verified. |
| Replacing global CSS regresses styling | Med | Med | Snapshot pages before migration; component-by-component cutover; visual diff via Playwright. |
| Role-gate refactor accidentally exposes a surface | Low | High | Server-component `RoleGate` is the only path; CI grep test ensures every page imports it. |
| Designers and engineers fork the token names | Med | Med | Tokens defined once in `_docs/tokens.md`; codegen the CSS variables from that file. |
| Old bookmarks 404 after removing duplicate routes | High | Low | `next.config.ts` permanent redirects. |
| Telemetry gaps hide regressions | Med | Med | Phase 4 includes route-level perf and action events. |

### 5.2 Out of Scope (this plan)

- Backend / API redesign beyond what `admin-gateway.ts` exposes.
- Customer-facing storefront UI.
- Mobile app shells.
- Localization beyond the existing `super-admin-i18n.ts` plumbing (we keep the seam, defer the content work).

---

## 6. Success Criteria

The transformation is "done" when SeaLand can credibly claim the following, with evidence:

1. **All five daily workflows complete in under a minute** of focused interaction (instrumented in `super-admin-analytics.ts`).
2. **No surface uses inline color or spacing** — every value comes from a token (CI grep + visual review).
3. **Every page** has loading, error, empty, and not-found states, and passes axe-core.
4. **No `.tsx` exceeds 400 lines, no `.ts` exceeds 600 lines** (CI check).
5. **One toast system, one drawer, one dialog** across the app.
6. **Saved views, URL filters, command palette** work consistently on every list surface.
7. **Dark mode** works end-to-end via tokens — no per-component overrides.
8. **Lighthouse** Performance ≥ 90, Accessibility ≥ 95 on every primary route.
9. **Playwright smoke** covers one happy path per surface; runs in CI.
10. **Adoption:** internal NPS ≥ 40 from staff after one month of Phase 4 ship; "would you go back to the old tool?" answered "no" by ≥ 80% of respondents.

---

## 7. Immediate Next Steps (Week 1)

1. Approve this plan with a single product owner and a single eng owner.
2. Stand up Tailwind v4 + tokens; delete `globals.css` after migrating used selectors into the token layer.
3. Decompose `super-admin-shell.tsx` into the four shell components and wire route-inventory-driven breadcrumbs.
4. Add `RoleGate` and the per-route `loading.tsx` / `error.tsx` / `not-found.tsx` triplets.
5. Re-skin Reviews and polish Media Library to validate the design system end-to-end.
6. Land redirects for `catalog`, `content-media`, `merchandising`, `pricing-inventory`.
7. Add a `_docs/` directory with: tokens, component cookbook, page anatomy, accessibility checklist, contribution guide.

Once these land, Phase 2 (Dashboard rebuild + Bookings work queue + Users polish) starts with the same primitives — and every subsequent surface gets cheaper to ship, not more expensive.

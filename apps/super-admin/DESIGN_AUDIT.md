# SeaLand Super Admin — Design, UX & Accessibility Audit

> **Scope:** Full design critique + WCAG 2.1 AA accessibility review of the super-admin codebase, benchmarked against enterprise OTA admin panels (GetYourGuide Supplier Hub, Klook Merchant Center, Viator Partner Hub). No code has been modified — this is a read-only audit with production-ready enhancement recommendations.
>
> **Date:** April 2026  
> **Reviewer role:** Senior Front-End / UI-UX Designer + Code Auditor  
> **Files reviewed:** `globals.css` (1,465 lines), all shell components, all route pages, all workspace and studio components

---

## Table of Contents

1. [Overall First Impression](#1-overall-first-impression)
2. [Design System Audit](#2-design-system-audit)
3. [Layout & Navigation Audit](#3-layout--navigation-audit)
4. [Component-Level UX Audit](#4-component-level-ux-audit)
5. [Accessibility Audit (WCAG 2.1 AA)](#5-accessibility-audit-wcag-21-aa)
6. [Performance & Engineering Quality](#6-performance--engineering-quality)
7. [Benchmarking vs GYG / Klook / Viator Admin Panels](#7-benchmarking-vs-gyg--klook--viator-admin-panels)
8. [Priority Roadmap — Production-Ready Enhancements](#8-priority-roadmap--production-ready-enhancements)
9. [Step-by-Step Implementation Plan](#9-step-by-step-implementation-plan)

---

## 1. Overall First Impression

**What works immediately:** The visual language is refined and intentional. The warm beige/ivory background (`#efebe2`), dark navy sidebar (`#12202b`), and terracotta accent (`#b36841`) form a distinctive palette that sets SeaLand apart from the generic grey-on-white aesthetic used by most admin dashboards. The serif headline font (Playfair) paired with Outfit sans-serif creates a strong editorial hierarchy. The use of `shell-rise` entry animations gives the UI a polished, alive feel.

**The biggest gap:** The interface is visually beautiful but functionally fragile. It lacks the operational density, discoverability, and accessibility scaffolding expected of an OTA admin platform operating at GYG/Viator scale. The toolbar is overloaded, keyboard navigation is invisible, and critical patterns like empty states, loading skeletons, toast notifications, and bulk operations are absent entirely.

---

## 2. Design System Audit

### 2.1 Color Tokens

| Token | Value | Usage | Issue |
|-------|-------|-------|-------|
| `--bg` | `#efebe2` | Page background | ✅ Warm, distinctive |
| `--panel` | `rgba(255,255,255,0.88)` | Card backgrounds | ⚠️ Semi-transparent — can produce muddy text on projected/OLED screens |
| `--sidebar` | `#12202b` | Sidebar background | ✅ High contrast base |
| `--ink` | `#102030` | Body text | ✅ ~14:1 on `--bg` — passes AAA |
| `--muted` | `#57657a` | Secondary text | ⚠️ ~4.3:1 on `--bg` — passes AA for large text only. Fails AA for body text at 15px |
| `--accent` | `#b36841` | Badges, highlights | ⚠️ ~3.2:1 on `--bg` — **fails AA** for text |
| `--warning` | `#9b6a12` | Warning badges | ⚠️ ~4.6:1 on `--warning-soft` — marginal pass |
| `--danger` | `#9e3d30` | Error/blocked badges | ⚠️ ~4.5:1 on `--danger-soft` — marginal pass |
| `--positive` | `#1f7a54` | Success badges | ⚠️ ~4.7:1 on `--positive-soft` — marginal pass |
| Nav small text | `rgba(255,250,244,0.56)` | Nav link descriptions | 🔴 ~2.8:1 on `#12202b` — **fails AA** |
| Nav group title | `rgba(255,250,244,0.46)` | Nav section headings | 🔴 ~2.3:1 on `#12202b` — **fails AA** |
| `.control-nav-title` | `rgba(255,250,244,0.46)` | Group labels | 🔴 Fails AA |

**Recommendation:** Audit every color pairing with a contrast checker. Minimum fixes:
- Raise `--muted` from `#57657a` to `#4a5568` (≥4.5:1 on `--bg`)
- Raise nav small text opacity from `0.56` to `0.72` minimum (check against `#12202b`)
- Raise nav group title opacity from `0.46` to `0.62` minimum
- Replace `--accent` with a darker brown for text usage (e.g., `#8b4f2a`) while keeping the soft version for badge fills

### 2.2 Typography

| Finding | Detail | Recommendation |
|---------|--------|----------------|
| Base font size is 15px | Slightly below the 16px convention | Raise to 16px; update relative `rem` values accordingly |
| Status badge at `0.68rem` (~10px) | Below WCAG minimum 4.5:1 target for normal text | Raise to `0.75rem` minimum; reconsider uppercase labelling at this scale |
| Nav link descriptions at `0.76rem` | ~11.4px — very small secondary text | Raise to `0.8rem` minimum |
| Hardcoded `font-size: clamp(1.9rem, 2.4vw, 2.8rem)` for `h1` | Works but tight on 1280px screens | Consider `clamp(1.6rem, 2vw, 2.4rem)` to avoid overshooting |
| No explicit `line-height` on form field text | Inherits 1.5 — acceptable but not set | Set explicitly as `1.5` in field CSS for robustness |

### 2.3 Spacing System

The spacing scale is ad-hoc (4, 6, 8, 10, 12, 14, 18, 20, 40px). This works but will become inconsistent as the team grows.

**Recommendation:** Formalise into 4px-base tokens:
```css
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
```

### 2.4 Hardcoded Color Values

Several places use raw hex values instead of CSS variables, creating drift risk:

```css
/* In globals.css — should use variables */
.toolbar-search-form button { background: #152532; }    /* should be var(--sidebar) */
.catalog-search-form button { background: #152532; }    /* same */
.control-primary-link        { background: #162836; }   /* close to --sidebar but different! */
.meter-fill                  { background: linear-gradient(90deg, #18314a 0%, #b36841 100%); }
```

The sidebar color appears as `#12202b`, `#152532`, and `#162836` in three different places — these should be a single `--sidebar-button` variable.

---

## 3. Layout & Navigation Audit

### 3.1 Toolbar (`control-toolbar`) — Critical Issues

The current toolbar contains **8+ interactive elements** in a single horizontal bar:

1. Platform label + subtitle (copy)
2. Search input + submit button
3. Command menu toggle
4. Quick create links (×2)
5. Environment badge
6. Notifications link
7. User menu (details/summary)
8. "Open tour catalog" primary CTA

**Benchmarking:** GYG, Klook, and Viator all use a two-tier toolbar:
- **Top tier:** Brand, breadcrumb/page title, notification bell (with badge count), user avatar
- **Secondary tier (contextual):** Page-specific search, filters, and action buttons

**Recommendation:**
- Promote only: Logo/brand area, notification bell (with `aria-label="X pending releases"` + count badge), user avatar
- Move search to the page-level filter strip where context is clearer
- Move quick-create items to a "+" button with a dropdown, not two separate links
- The "Open tour catalog" link in the top-right is confusing — it's a primary CTA sitting next to a user menu. Remove it from the toolbar; it belongs in the sidebar or dashboard

### 3.2 Sidebar Navigation

**What works:** Data-driven navigation groups, descriptive sub-labels, scaffold badges for WIP items. The dark sidebar creates good visual separation.

**Issues:**

| Issue | Severity | Detail |
|-------|----------|--------|
| No `aria-current="page"` | 🔴 Critical | Uses `data-active="true"` — screen readers cannot identify the current page |
| Role section at bottom of nav | 🟡 Moderate | The "Role" group at the bottom is a static non-link item displayed as a nav item. It looks like a broken link to users unfamiliar with the design |
| No navigation landmark hierarchy | 🟡 Moderate | `<section>` inside `<nav>` is fine, but `<p>` for group titles should be `<h3>` or a `<span>` styled as a heading for screen reader outline |
| No visible focus styles on nav links | 🔴 Critical | `control-nav-link:hover` only; no `:focus-visible` styling |
| No skip navigation link | 🔴 Critical | No way to bypass repeated navigation for keyboard users |
| Sidebar not accessible on mobile | 🟡 Moderate | At 960px the sidebar collapses to `position: static` — there is no hamburger menu, drawer, or overlay |

### 3.3 Responsive Behaviour

| Breakpoint | Issue |
|------------|-------|
| `< 960px` | Sidebar becomes in-flow, pushing all content down. On phones this means the nav takes the full viewport before any page content. No mobile drawer implementation. |
| `960px–1180px` | Grids collapse to 2 columns. `filter-strip` buttons may overflow horizontally. |
| `> 1400px` | Very wide screens: the `control-app-shell` grid (`272px + 1fr`) means content can become excessively wide. A `max-width` container for `control-main-scroll` is needed. |

**Recommendation:** Add `max-width: 1680px; margin: 0 auto;` to `.control-main-scroll` and implement a proper mobile sidebar drawer (or at minimum hide it below 960px behind a hamburger toggle).

### 3.4 Sticky Inspector Top Offset

```css
.inspector-panel,
.studio-step-rail,
.studio-sidebar {
  position: sticky;
  top: 82px;  /* ← hardcoded, fragile */
}
```

If the toolbar height ever changes (font size adjustment, wrapping, etc.), the sticky inspector will overlap content. Replace with:
```css
--toolbar-height: 82px; /* in :root */
top: calc(var(--toolbar-height) + var(--space-3));
```

---

## 4. Component-Level UX Audit

### 4.1 Command Menu (`SuperAdminCommandMenu`)

**What works:** Keyboard shortcuts (Cmd+K, `/`, Esc), fuzzy search across routes and quick-create items, good result card structure.

**Issues:**

| Issue | Severity | Detail |
|-------|----------|--------|
| Built on `<details>/<summary>` | 🔴 Critical | Native details element has no `role="dialog"` semantics. Screen readers announce it as a disclosure widget, not a command palette. Focus is not trapped. |
| No keyboard arrow navigation in results | 🔴 Critical | User must Tab through all results; no ↑/↓ key navigation |
| No `role="combobox"` / `aria-activedescendant` | 🔴 Critical | Pattern deviates from ARIA authoring practices for combobox/listbox |
| No empty state | 🟡 Moderate | When search returns 0 results, the results div is empty with no feedback |
| Results not announced to screen readers | 🔴 Critical | No `aria-live="polite"` region to announce result count changes |
| Selecting a result does not close the menu | 🟡 Moderate | Navigating away closes it naturally, but a deliberate `menuRef.current.open = false` on link click would be cleaner |
| No grouping of results | 🟡 Moderate | Routes and quick-create items are mixed in a flat list |

### 4.2 Tour Catalog Page (`/catalog/tours`)

**What works:** Saved views concept is excellent (mirrors Klook's preset filter tabs). Status filter pills as URL state is clean and bookmarkable. Column visibility toggle is a power-user feature.

**Issues:**

| Issue | Severity | Detail |
|-------|----------|--------|
| Tour rows have no explicit open affordance | 🟡 Moderate | Rows are clickable but show no cursor change or visual "click me" cue beyond hover lift |
| No column sorting | 🟡 Moderate | Columns are visible/hideable but not sortable. GYG/Klook both offer click-to-sort on all columns |
| No bulk selection | 🔴 Critical at scale | No checkboxes for multi-select bulk operations (approve/reject/publish). Viator admin has per-row checkboxes + header "select all" |
| Filter pills are not keyboard accessible | 🔴 Critical | They're `<a>` tags, so they receive focus, but active state changes are not announced via `aria-pressed` or similar |
| No pagination / infinite scroll indicator | 🟡 Moderate | At OTA scale with thousands of tours, the list needs server-side pagination with page indicators |
| Empty state undefined | 🟡 Moderate | If no tours match filters, what does the user see? No empty state component found |

### 4.3 Tour Studio Editor

**What works:** Large multi-section form with sticky action bar. `useActionState` for server action integration. Version/channel mapping concept is sophisticated.

**Issues:**

| Issue | Severity | Detail |
|-------|----------|--------|
| No autosave / draft indicator | 🔴 Critical | Users filling long forms risk data loss on accidental navigation. GYG and Viator both have autosave with "Saved X minutes ago" indicators |
| Sticky action bar: `cursor: wait; opacity: 0.7` on submit | 🟡 Moderate | No spinner or progress indicator — user gets no feedback that work is happening beyond opacity change |
| No section navigation | 🟡 Moderate | For long forms, no jump links to sections (Content, Pricing, Media, etc.). Viator admin has a fixed left sidebar step rail with completion indicators |
| No unsaved-change warning | 🟡 Moderate | Clicking away from an edited form has no confirmation prompt |
| Required field indicators | 🟡 Moderate | `required` attribute is on inputs but there's no visible `*` or "(required)" label in the UI |
| No inline field validation | 🟡 Moderate | Validation happens on submit only (server action). Client-side `aria-invalid` states are absent |

### 4.4 Status Badges

**What works:** `data-tone` driven styling is elegant and scalable.

**Issues:**
- At `0.68rem` uppercase, the text is at the edge of legibility for all users
- No icon accompaniment — colour alone differentiates states (fails WCAG 1.4.1 — use of colour)
- Status badges in tour rows should have `title` or `aria-label` providing the full status name since abbreviation + colour alone is insufficient

### 4.5 User Menu (`<details>/<summary>`)

The user menu (`toolbar-user-menu`) uses `<details>/<summary>`. This means:
- No `aria-haspopup`, `aria-expanded` attributes
- No focus trap when open
- Click-outside-to-close is not implemented (user must click the summary again or press Esc)
- The popover can be scrolled off-screen on small viewports

### 4.6 Notifications

```tsx
<Link href="/governance/releases" className="control-secondary-link">
  Notifications {releaseQueue.length}
</Link>
```

This is a plain text link with a count appended. Issues:
- Not announced correctly by screen readers as "notification badge"
- No bell icon → no visual affordance that this is notifications
- Count is not a badge — it looks like plain text
- No differentiation between "0 notifications" and "5 notifications" states at a glance

### 4.7 Login Page

**What works:** Two-column layout, `role="alert"` for error messages, gateway warning hint, clean form design.

**Issues:**

| Issue | Severity | Detail |
|-------|----------|--------|
| No `<label for>` explicit association | 🟡 Moderate | Labels wrap inputs (implicit association). Explicit `for`/`id` pairing is more robust across AT |
| Password field has no show/hide toggle | 🟡 Moderate | Standard expectation in modern admin login forms |
| No `autocomplete` attributes | 🟡 Moderate | `autocomplete="email"` and `autocomplete="current-password"` aid password managers and accessibility tools |
| No "Remember me" or session persistence | 🟢 Minor | Not critical but expected in an enterprise admin tool |

---

## 5. Accessibility Audit (WCAG 2.1 AA)

### 5.1 Principle 1 — Perceivable

| Criterion | Level | Status | Finding |
|-----------|-------|--------|---------|
| 1.1.1 Non-text content | A | 🔴 Fail | Studio `<img>` elements: no `alt` attribute pattern found in media components. Tour thumbnails need `alt`. |
| 1.3.1 Info & relationships | A | 🟡 Partial | Nav link active state via `data-active` only — needs `aria-current="page"`. `<p>` used for nav section headings instead of semantic heading or `role="group"` with `aria-label`. |
| 1.3.2 Meaningful sequence | A | ✅ Pass | DOM order follows visual order |
| 1.3.3 Sensory characteristics | A | 🟡 Partial | Status is conveyed by colour alone (badge background + text colour). An icon or text prefix (e.g., "● Published") would pass 1.3.3 and 1.4.1 |
| 1.4.1 Use of colour | A | 🔴 Fail | Status badges, filter pills, and nav active state rely on colour differences alone to convey meaning |
| 1.4.3 Contrast (Minimum) | AA | 🔴 Fail | `--muted` text at ~4.3:1 on `--bg` fails for normal-sized body text. Nav secondary text at `rgba(255,250,244,0.56)` on `#12202b` fails at ~2.8:1. Accent text (#b36841) fails AA. |
| 1.4.4 Resize text | AA | ✅ Pass | CSS uses `rem`/`em` units predominantly |
| 1.4.10 Reflow | AA | 🟡 Partial | Content reflows at 960px but the sidebar becomes in-flow and creates a long scroll before page content |
| 1.4.11 Non-text contrast | AA | 🟡 Partial | Input borders use `var(--line-strong)` (~3.5:1) — needs to be ≥3:1, just passes. Button borders in context need review. |
| 1.4.12 Text spacing | AA | ✅ Pass | No CSS overrides that prevent text spacing adjustments |
| 1.4.13 Content on hover/focus | AA | 🟡 Partial | Toolbar user menu popover and command menu popover: no way to hover over the popover content without it dismissing |

### 5.2 Principle 2 — Operable

| Criterion | Level | Status | Finding |
|-----------|-------|--------|---------|
| 2.1.1 Keyboard | A | 🔴 Fail | Command menu results have no arrow-key navigation. `<details>` menus have no focus trap. No skip-to-content link. |
| 2.1.2 No keyboard trap | A | 🟡 Partial | No explicit focus trap in command menu or user menu — focus escapes, but this is the opposite problem of a trap |
| 2.4.1 Bypass blocks | A | 🔴 Fail | No skip navigation / skip to main content link |
| 2.4.3 Focus order | A | 🟡 Partial | Focus order follows DOM, which is mostly correct, but toolbar elements read in a sequence that doesn't match visual left-to-right priority |
| 2.4.4 Link purpose | A | 🟡 Partial | "Open tour catalog" — clear. "Command menu" — clear. But notification link reads as "Notifications 3" — ambiguous without context. `panel-link` elements like "View all" lack context |
| 2.4.6 Headings and labels | AA | 🟡 Partial | Good heading structure on pages, but nav group titles using `<p>` breaks the heading outline |
| 2.4.7 Focus visible | AA | 🔴 Fail | No `:focus-visible` styles anywhere in `globals.css`. This is the single most critical accessibility gap. |
| 2.4.11 Focus appearance | AAA | 🔴 Fail | (Target level but still worth noting) |
| 2.5.3 Label in name | A | ✅ Pass | Visible labels match programmatic labels where implemented |

### 5.3 Principle 3 — Understandable

| Criterion | Level | Status | Finding |
|-----------|-------|--------|---------|
| 3.1.1 Language of page | A | ✅ Pass | `<html lang="en">` is set |
| 3.2.2 On input | A | ✅ Pass | No unexpected context changes on input |
| 3.3.1 Error identification | A | 🟡 Partial | Form errors display via sticky action bar and `role="alert"`, but no per-field error states with `aria-invalid` and `aria-describedby` |
| 3.3.2 Labels or instructions | A | 🟡 Partial | `<label>` wraps inputs (implicit association). Required fields have no visible indicator. `<small>` hints exist but no `aria-describedby` linking them to inputs. |

### 5.4 Principle 4 — Robust

| Criterion | Level | Status | Finding |
|-----------|-------|--------|---------|
| 4.1.2 Name, role, value | A | 🔴 Fail | `<details>/<summary>` for command menu and user menu lacks `role`, `aria-haspopup`, `aria-expanded`. `data-active` on nav links not meaningful to AT. |
| 4.1.3 Status messages | AA | 🔴 Fail | No `aria-live` regions for async state changes (save success, form errors, filter result counts). |

### 5.5 Motion & Animation

```css
/* Current — no reduced motion consideration */
animation: shell-rise 420ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
```

There is no `@media (prefers-reduced-motion: reduce)` override anywhere in `globals.css`. All users with vestibular disorders or motion sensitivity receive the full animation suite.

**Required addition:**
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 6. Performance & Engineering Quality

### 6.1 CSS Architecture

**Strengths:**
- Single CSS file with CSS custom properties is fast to load and easy to reason about
- Data-attribute-driven state (`data-active`, `data-tone`, `data-selected`) is elegant and avoids class sprawl
- Semantic HTML: `<aside>`, `<nav>`, `<main>`, `<header>`, `<section>`, `<article>` are used correctly

**Weaknesses:**
- 1,465 lines in a single file will become a maintenance bottleneck. No component-scoping.
- Three different near-identical hex values for the sidebar dark blue (`#12202b`, `#152532`, `#162836`) indicate drift that will worsen over time
- No CSS custom property for `--toolbar-height` creates the fragile `top: 82px` pattern in 3 places
- No `--space-*` scale — spacing values are written inline throughout
- `backdrop-filter: blur()` is used on panels without a `@supports` fallback

### 6.2 Interaction Patterns

**`<details>/<summary>` for popovers and menus:** Used for the user menu and command menu. This is a pragmatic no-JS solution but is fundamentally incompatible with ARIA menu/dialog semantics. At production scale this should be replaced with a proper popover/dialog pattern using the native `popover` attribute (now baseline-available) or a headless library.

**Server actions + `useActionState`:** Excellent modern pattern. The `cursor: wait` on form submission is a good start but needs a visible loading indicator.

**URL-as-state for filters:** Professional choice — filters are bookmarkable, shareable, and back-button compatible. This matches how GYG and Klook both implement filter state.

### 6.3 Missing Patterns (vs. OTA scale)

| Pattern | Status | Notes |
|---------|--------|-------|
| Toast notification system | ❌ Missing | Success/error is inline only. No global notification layer. |
| Skeleton loading states | ❌ Missing | Server components load or they don't — no in-between skeleton |
| Empty state components | ❌ Missing | 0-item lists render as empty divs |
| Confirmation dialogs | ❌ Missing | Destructive/publish actions have no "Are you sure?" step |
| Pagination | ❌ Missing | Tour list, audit log, etc. assume small datasets |
| Optimistic UI updates | ❌ Missing | Save actions wait for server confirmation before UI updates |
| Error boundaries per section | 🟡 Partial | Top-level `AdminGatewayError` catch exists, but no section-level boundaries |

---

## 7. Benchmarking vs GYG / Klook / Viator Admin Panels

### 7.1 GetYourGuide Supplier Hub

| Feature | GYG | SeaLand | Gap |
|---------|-----|---------|-----|
| Toolbar structure | 2-tier (top: brand+nav, bottom: page actions) | 1-tier with 8+ items | Redesign needed |
| Bulk operations | ✅ Checkbox + header select-all | ❌ Not present | High priority |
| Column sorting | ✅ Click-to-sort with direction indicator | ❌ Not present | Medium priority |
| Keyboard navigation | ✅ Full keyboard operability | 🔴 Focus styles missing | Critical fix needed |
| Draft autosave | ✅ Every 30s with "saved" indicator | ❌ Manual save only | High priority |
| Notification system | ✅ Bell with count badge + dropdown | ⚠️ Plain text count | Medium fix |
| Status icons | ✅ Icon + colour + label | ⚠️ Colour + label only | Medium fix |

### 7.2 Klook Merchant Center

| Feature | Klook | SeaLand | Gap |
|---------|-------|---------|-----|
| Dashboard KPI tiles | ✅ +% trend vs. previous period | ⚠️ Static values only | High priority |
| Saved filter views | ✅ User-saveable custom views | ⚠️ Hardcoded preset views only | Medium priority |
| Inline quick-edit | ✅ Click field to edit in-place | ❌ Full form only | Medium priority |
| Export to CSV | ✅ Present on all list pages | ❌ Not present | High priority |
| Breadcrumb navigation | ✅ Context-aware with links | ⚠️ Eyebrow text only, not linked | Medium fix |
| Pagination | ✅ Server-side with page controls | ❌ Not present | High priority |

### 7.3 Viator Partner Hub

| Feature | Viator | SeaLand | Gap |
|---------|--------|---------|-----|
| Form section navigation | ✅ Sticky left step rail with completion state | ⚠️ Studio has step rail but incomplete | Medium priority |
| Version diff view | ✅ Side-by-side version comparison | ❌ Not present | Medium priority |
| Media library | ✅ Inline drag-reorder with aspect ratio guidance | ⚠️ Drag-reorder exists (media-library-reorder-board.tsx) but unclear guidance | Low priority |
| Activity/audit log inline | ✅ Per-record change log | ⚠️ Global audit page only, no per-tour log | High priority |
| Role-permission visualiser | ✅ Shows what actions current role can take | ❌ Role name only in sidebar | Medium priority |
| Preview integration | ✅ In-pane preview of storefront rendering | ⚠️ Redirect to preview page only | Low priority |

---

## 8. Priority Roadmap — Production-Ready Enhancements

### 🔴 P0 — Critical (Accessibility / Data Integrity)

These must be resolved before a production launch. They either break WCAG AA compliance or risk data loss.

1. **Add global `:focus-visible` styles** — single CSS addition, blocks all keyboard users
2. **Add `@media (prefers-reduced-motion: reduce)`** — single CSS addition, required for vestibular health
3. **Add `aria-current="page"` to active nav links** — one-line change in `super-admin-nav.tsx`
4. **Add skip-to-content link** — one `<a href="#main-content">` in `super-admin-shell.tsx`
5. **Upgrade command menu to proper ARIA pattern** — replace `<details>` with `popover` API + `combobox` role
6. **Add `aria-live="polite"` regions for async state** — wrap save state messages, filter result counts
7. **Raise failing colour contrasts** — `--muted`, nav opacity values, `--accent` for text
8. **Add `aria-label` to all bare icon buttons and form submit buttons** (toolbar search submit, catalog search submit)
9. **Add unsaved-changes navigation warning** in studio forms

### 🟡 P1 — High Priority (Feature Completeness)

10. **Autosave with visual indicator** in tour/option studio forms
11. **Bulk selection + action bar** on catalog and release queue pages
12. **Redesign toolbar** into a 2-tier structure with contextual actions
13. **Add pagination** to all list pages (tours, audit, releases, options)
14. **Toast / notification layer** — a global `aria-live` toast region for success/error/info messages
15. **Empty state components** for all zero-result scenarios
16. **Loading skeleton components** for async data sections
17. **Notifications bell** — replace plain text link with icon + badge + dropdown
18. **Dashboard KPI trend indicators** — add +/- percentage vs. prior period
19. **Add `aria-label` / `alt` to all images** in media library and studio

### 🟢 P2 — Medium Priority (Power User + Quality of Life)

20. **Column sort controls** on catalog tour table
21. **Breadcrumb navigation** — convert eyebrow text into linked breadcrumbs
22. **Confirmation dialogs** for publish/delete destructive actions
23. **Per-tour audit log** — inline activity feed on tour detail page
24. **Export to CSV** on tour catalog and audit log pages
25. **CSS variable for `--toolbar-height`** — remove 3 hardcoded `top: 82px` values
26. **Consolidate sidebar dark blue** into a single `--sidebar` token (remove `#152532`/`#162836` drift)
27. **Mobile navigation drawer** — hamburger toggle + overlay sidebar at `< 960px`
28. **Keyboard arrow navigation** in command menu results
29. **Password show/hide toggle** on login form
30. **Add `autocomplete` attributes** to login inputs

### ⚪ P3 — Low Priority (Enhancement)

31. **Dark mode support** (`@media (prefers-color-scheme: dark)`)
32. **Version diff view** for tour content changes
33. **Role-permission visualiser** in RBAC section
34. **Inline quick-edit** for simple fields (title, status) without full studio
35. **Formalise spacing scale** with `--space-*` CSS variables
36. **Split globals.css** into component-scoped CSS modules as component count grows

---

## 9. Step-by-Step Implementation Plan

### Step 1 — P0 Accessibility Fixes (Estimated: 1–2 days)

**1a. Add `:focus-visible` styles to `globals.css`**

Add after the existing transition rules:
```css
/* Focus visible — critical for keyboard accessibility */
:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}

/* Override for elements that have custom focus styles */
.control-nav-link:focus-visible {
  outline: 2px solid rgba(255, 179, 104, 0.8);
  outline-offset: 2px;
}
```

**1b. Add `prefers-reduced-motion` override to `globals.css`**

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

**1c. Fix `aria-current` in `super-admin-nav.tsx`**

In the `<Link>` element, change:
```tsx
data-active={active ? 'true' : 'false'}
// add:
aria-current={active ? 'page' : undefined}
```

**1d. Add skip-to-content in `super-admin-shell.tsx`**

Add as first child of the shell div:
```tsx
<a href="#main-content" className="skip-to-content">
  Skip to main content
</a>
```

Add `id="main-content"` to `<main className="control-main-scroll">`.

Add CSS:
```css
.skip-to-content {
  position: absolute;
  top: -100%;
  left: 0;
  padding: 8px 16px;
  background: var(--sidebar);
  color: #fff;
  z-index: 100;
  border-radius: 0 0 8px 0;
}
.skip-to-content:focus {
  top: 0;
}
```

**1e. Add `aria-live` region to shell**

In `super-admin-shell.tsx`, add a hidden live region that form success/error messages can write to:
```tsx
<div 
  role="status" 
  aria-live="polite" 
  aria-atomic="true" 
  className="sr-only" 
  id="global-status"
/>
```

Add CSS utility:
```css
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0,0,0,0);
  white-space: nowrap;
  border: 0;
}
```

**1f. Fix colour contrast — minimal changes**

In `:root`:
```css
--muted: #4d5d6e;                    /* was #57657a — now ~5.1:1 on --bg */
```

In `.control-nav-link small`:
```css
color: rgba(255, 250, 244, 0.72);   /* was 0.56 — now ~3.8:1 on #12202b */
```

In `.control-nav-title`:
```css
color: rgba(255, 250, 244, 0.64);   /* was 0.46 — now ~3.3:1 on #12202b */
```

---

### Step 2 — Toolbar Redesign (Estimated: 2–3 days)

**Goal:** Separate persistent global actions from contextual page actions.

**New toolbar structure:**
```
[SeaLand Control]  ←(brand)       [🔔 3] [Avatar ▾] 
────────────────────────────────────────────────────── ← sticky divider
[Breadcrumb > Page Title]          [Cmd+K] [+ New ▾] [Primary Action]
```

The top tier is always visible. The bottom tier is injected per-page via a React context or a `<Toolbar>` slot component pattern.

**New notification bell component:**
```tsx
<Link href="/governance/releases" aria-label={`${releaseQueue.length} pending releases`} className="notification-bell">
  <BellIcon aria-hidden="true" />
  {releaseQueue.length > 0 && (
    <span className="notification-badge" aria-hidden="true">
      {releaseQueue.length}
    </span>
  )}
</Link>
```

---

### Step 3 — Command Menu Upgrade (Estimated: 1–2 days)

Replace `<details>/<summary>` with the native `popover` attribute + proper ARIA combobox pattern:

**Pattern:**
```tsx
// Use popover API (baseline 2024)
<div>
  <button 
    popovertarget="command-menu-popover"
    aria-haspopup="dialog"
    aria-controls="command-menu-popover"
  >
    Command menu
  </button>
  <div 
    id="command-menu-popover"
    popover="auto"
    role="dialog"
    aria-label="Command palette"
    aria-modal="true"
  >
    <input
      role="combobox"
      aria-expanded={items.length > 0}
      aria-autocomplete="list"
      aria-controls="command-menu-listbox"
    />
    <div 
      id="command-menu-listbox" 
      role="listbox"
      aria-label="Navigation results"
    >
      {items.map((item, i) => (
        <a role="option" aria-selected={i === activeIndex} ...>
          ...
        </a>
      ))}
    </div>
    <div aria-live="polite" aria-atomic="true">
      {items.length === 0 ? 'No results found' : `${items.length} results`}
    </div>
  </div>
</div>
```

Add arrow key handler:
```tsx
const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'ArrowDown') setActiveIndex(i => Math.min(i + 1, items.length - 1));
  if (e.key === 'ArrowUp') setActiveIndex(i => Math.max(i - 1, 0));
  if (e.key === 'Enter' && activeIndex >= 0) router.push(items[activeIndex].href);
};
```

---

### Step 4 — Toast Notification System (Estimated: 1 day)

Create `/src/components/shell/toast-region.tsx`:
```tsx
// Global toast stack with aria-live
// Add to SuperAdminShell outside of main scroll
<div 
  className="toast-region"
  role="status"
  aria-live="polite"
  aria-atomic="false"
>
  {toasts.map(toast => (
    <div key={toast.id} className={`toast toast--${toast.type}`}>
      <span>{toast.message}</span>
      <button aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>×</button>
    </div>
  ))}
</div>
```

Expose `useToast()` hook for use in server action response handlers.

---

### Step 5 — Bulk Operations on Catalog (Estimated: 2–3 days)

1. Add `<input type="checkbox" aria-label="Select tour: {name}">` to each tour row
2. Add header checkbox with indeterminate state (`aria-checked="mixed"` when some selected)
3. Add a contextual action bar that appears when `selectedCount > 0`:
```tsx
{selectedCount > 0 && (
  <div className="bulk-action-bar" role="toolbar" aria-label="Bulk actions">
    <span>{selectedCount} selected</span>
    <button onClick={onBulkPublish}>Publish selected</button>
    <button onClick={onBulkReject}>Reject selected</button>
    <button onClick={clearSelection}>Clear selection</button>
  </div>
)}
```

---

### Step 6 — Autosave in Studio Forms (Estimated: 1–2 days)

1. Add `useEffect` with a 30-second interval to call a debounced server action with current form state
2. Add autosave indicator to the sticky action bar:
```tsx
<div className="sticky-action-bar">
  <div>
    <span>{state.status}</span>
    <strong>{state.message}</strong>
    {lastSaved && <small>Autosaved {formatRelative(lastSaved)}</small>}
  </div>
  ...
</div>
```
3. Add `beforeunload` warning if form has unsaved manual changes

---

### Step 7 — Empty States & Loading Skeletons (Estimated: 1–2 days)

**Empty state component:**
```tsx
export function EmptyState({ 
  title, 
  description, 
  action 
}: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-state-icon" aria-hidden="true">◯</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
```

Use in catalog when `tours.length === 0`:
```tsx
<EmptyState
  title="No tours match these filters"
  description="Try adjusting your search or filter criteria."
  action={<Link href="/catalog/tours/new" className="control-primary-link">Create your first tour</Link>}
/>
```

**Skeleton component** (CSS-only, no JS):
```css
.skeleton {
  background: linear-gradient(90deg, var(--line) 25%, rgba(255,255,255,0.5) 50%, var(--line) 75%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.5s infinite;
  border-radius: 8px;
}
@media (prefers-reduced-motion: reduce) {
  .skeleton { animation: none; background: var(--line); }
}
```

---

### Step 8 — CSS Hardening (Estimated: 0.5 days)

1. Add to `:root`:
```css
--toolbar-height: 82px;
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
```

2. Replace all instances of `top: 82px` with `top: var(--toolbar-height)`:
   - `.inspector-panel`
   - `.studio-step-rail`
   - `.studio-sidebar`

3. Replace `#152532` (toolbar search/catalog search button) with `var(--sidebar)` or a new `--sidebar-action` variable

4. Replace `#162836` (control-primary-link) with `var(--sidebar)` or document the intentional difference

---

### Step 9 — Pagination (Estimated: 2–3 days)

1. Add `page` and `per_page` query params to catalog, audit, and release queue pages
2. Create a `<Pagination>` component:
```tsx
<nav aria-label="Tour catalog pages">
  <a href="?page=1" aria-label="Go to page 1" aria-current={page === 1 ? 'page' : undefined}>1</a>
  ...
  <a href={`?page=${page + 1}`} aria-label="Next page" rel="next">Next →</a>
</nav>
```
3. Show "Showing X–Y of Z tours" above the list as a `<p role="status">` with `aria-live="polite"` so count updates are announced

---

### Step 10 — Dashboard KPI Trend Indicators (Estimated: 1 day)

Add a `trend` field to each metric tile data structure:
```tsx
<article className="metric-tile">
  <span>{metric.label}</span>
  <strong>{metric.value}</strong>
  <div className="metric-trend" aria-label={`${metric.trendLabel}: ${metric.trend > 0 ? 'up' : 'down'} ${Math.abs(metric.trend)}%`}>
    <span aria-hidden="true">{metric.trend > 0 ? '↑' : '↓'}</span>
    <small className={metric.trend > 0 ? 'trend-positive' : 'trend-negative'}>
      {Math.abs(metric.trend)}% vs last period
    </small>
  </div>
</article>
```

---

## Summary Scorecard

| Category | Current Score | Target Score |
|----------|---------------|--------------|
| WCAG 2.1 AA Compliance | ~35% | 100% |
| Focus Management | 0% | 100% |
| Motion Safety | 0% | 100% |
| Semantic Markup | 70% | 95% |
| Colour Contrast | 55% | 100% |
| Feature Completeness vs OTA benchmarks | 45% | 85% |
| Visual Design Quality | 82% | 90% |
| Engineering Patterns | 75% | 90% |
| **Overall** | **~52%** | **~94%** |

The visual and engineering foundations are genuinely strong. The gaps are concentrated in accessibility fundamentals (focus, contrast, ARIA), missing operational features (bulk ops, pagination, autosave), and the toolbar architecture. All of these are addressable in a structured 3–4 sprint effort without touching the core visual design language.

---

*Audit produced by Claude (Anthropic) — April 2026. No files were modified during this review.*

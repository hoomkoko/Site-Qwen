# OTA Super-Admin & Supplier Panel — Design System Enhancement Plan

**Version:** 1.0  
**Date:** April 2026  
**Scope:** Super-admin control plane, Tour Studio, Option Studio, Media Library  
**Approach:** Based on direct codebase audit + competitive analysis of GYG, Viator, Klook supplier portals

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Competitive Landscape Analysis](#2-competitive-landscape-analysis)
3. [Current Design System Audit](#3-current-design-system-audit)
4. [Tour Studio — Deep-Dive Audit & Enhancements](#4-tour-studio--deep-dive-audit--enhancements)
5. [Option Studio — Deep-Dive Audit & Enhancements](#5-option-studio--deep-dive-audit--enhancements)
6. [Studio Cross-Consistency Framework](#6-studio-cross-consistency-framework)
7. [Media Library — Redesign Plan](#7-media-library--redesign-plan)
8. [Edit Flow & Autosave Strategy](#8-edit-flow--autosave-strategy)
9. [Component Library Gaps & Additions](#9-component-library-gaps--additions)
10. [Navigation & Information Architecture](#10-navigation--information-architecture)
11. [Super-Admin vs Supplier Role Split](#11-super-admin-vs-supplier-role-split)
12. [Implementation Phases & Priorities](#12-implementation-phases--priorities)

---

## 1. Executive Summary

This document provides a production-ready design system enhancement plan for an OTA (Online Travel Agency) admin platform, based on:

- **Direct source audit** of `tour-studio-editor-form.tsx`, `option-studio-editor-form.tsx`, `media-library` pages and components, the control-plane primitive library, and navigation shell.
- **Competitive analysis** of GetYourGuide (GYG), Viator, and Klook supplier/partner portals, benchmarking their product-builder UX, multi-step flows, and media management patterns.

### Critical findings

The platform has a **solid architectural foundation** — well-structured section navigation, a consistent tone-based status badge system, a `PublishReadinessPanel`, and sticky action bars. However, five high-impact issues require resolution before the platform can scale to supplier-facing use:

1. **Pipe-delimited textarea anti-pattern** — Complex structured data (pricing tiers, operating windows, itinerary entries, FAQs, meeting points, add-ons, booking questions) is stored and edited as `field1 | field2 | field3` in raw textareas. This is a super-admin debugging shortcut masquerading as a UI.
2. **Long vertical accumulation** — Tour Studio has 9 sequential sections, Option Studio has 7, and the Media Library page stacks 6+ vertical regions. No section is collapsible; scrolling becomes the primary navigation mode.
3. **Section naming and structure inconsistency** — Tour Studio uses "Basics / Commercials / Quality / Publish"; Option Studio uses "Identity / Pricing Posture / Validation / Preview-Publish." Same concept, different names and grouping logic.
4. **No autosave or draft protection** — A single form submit at the bottom of each studio. "Back to tours" and "Save" share the same sticky bar; accidental navigation discards all work.
5. **Media Library review inline-forms** — The review queue renders a complete edit form for each image inline in a vertical list, creating an enormous page height with no way to batch or triage efficiently.

---

## 2. Competitive Landscape Analysis

### 2.1 GetYourGuide (GYG) — Supplier Portal

GYG's product builder (accessed via `supplier.getyourguide.com`) uses a **guided product builder wizard** that walks suppliers through sequential, non-skippable steps. Key UX patterns relevant to this platform:

- **Required option minimum**: GYG enforces that every product must have at least one option before publishing. The UI blocks progression on the Publish step until an option with valid pricing exists — matching this platform's `sectionStatus.commercials` check, but GYG makes it a hard gate with a clear call-to-action to "Add an option."
- **Option differentiation copy**: GYG prompts suppliers to articulate "how this option differs from the standard" at option-creation time, preventing the all-too-common pattern of 5 identical-looking options. This maps to the `differenceFromBase` field in `option-studio-editor-form.tsx` — currently buried in the Commercial Notes section.
- **Pricing category enforcement**: Adult / Child / Infant prices are presented as a required table, not separate number inputs. The visual difference helps suppliers see coverage gaps at a glance.
- **Product readiness score**: GYG surfaces a "Quality score" on the listing card in the portal dashboard — not just in the edit form. This creates ambient awareness of incomplete listings.

### 2.2 Viator (TripAdvisor) — Supplier Management Center

Viator's "Smart Creator" (AI-assisted listing builder) and Management Center have introduced patterns worth adopting:

- **Section-by-section save**: Each section (Description, Pricing, Photos, Cancellation Policy) is independently saveable with its own Submit button. The user is never asked to scroll to a single save at the bottom of a 1,000-line form.
- **Photo upload as a first-class step**: Viator recommends 6–9 photos and enforces minimum photo count before a listing can go live. Their media upload is a dedicated modal flow, not URL text fields.
- **Inline validation with contextual hints**: When a required field is empty, Viator shows a contextual tooltip explaining *why* it matters for booking conversion, not just "required." For example, "Tours with 6+ photos get 3× more bookings."
- **AI pre-fill**: Smart Creator uses the supplier's description to auto-suggest title, highlights, and inclusions/exclusions. This is a meaningful operator assist for the content section.

### 2.3 Klook — Merchant Center

Klook's merchant portal takes a **content form + review model**: Klook's team handles the initial listing build, and suppliers review before going live. For internally-operated platforms this creates relevant patterns:

- **Structured content review workflow**: Rather than ad-hoc inline forms per asset, Klook queues items in a triage-style list with batch approval actions. This directly addresses the review queue UX problem in the current media library.
- **Operator app + web split**: Klook separates booking management (mobile-first app) from listing management (desktop web), reducing cognitive load on each surface. The partner app handles QR scans and booking confirmations; the portal handles catalog.
- **Status-first dashboard**: Merchant center leads with a status-forward dashboard: how many listings are live, in review, or missing information — before showing any editing controls.

### 2.4 Airbnb Experiences — Host Tools

Though not a direct OTA competitor, Airbnb's host onboarding offers the best-in-class progressive disclosure model:

- **One question per screen** in initial creation flows, expanding to section editors after the initial draft exists.
- **Persistent draft state**: Hosts can exit mid-flow and return; every step autosaves. The "continue where you left off" pattern prevents data loss entirely.
- **Checklist-driven completion**: A "What's left to do" list on the dashboard drives suppliers back into incomplete sections rather than making them scroll through a long editor.

### 2.5 Key Benchmarks Summary

| Pattern | GYG | Viator | Klook | Airbnb | This Platform |
|---|---|---|---|---|---|
| Section-by-section save | ✗ | ✓ | ✗ | ✓ | ✗ |
| Hard-gate publish on blockers | ✓ | ✓ | ✓ | ✓ | Soft only |
| Autosave / draft persistence | Partial | ✓ | ✗ | ✓ | ✗ |
| Visual media picker (not URL input) | ✓ | ✓ | ✓ | ✓ | ✗ |
| Structured pricing tier table | ✓ | ✓ | ✓ | N/A | Textarea |
| Required steps / completion checklist | ✓ | ✓ | ✓ | ✓ | Partial |
| Contextual inline validation hints | ✗ | ✓ | ✗ | ✓ | ✗ |
| AI-assisted content | ✗ | ✓ | ✗ | ✗ | ✗ |

---

## 3. Current Design System Audit

### 3.1 Token Coverage

| Category | Defined via | Gaps |
|---|---|---|
| Colors / Tones | `data-tone` attribute-driven CSS (ready, watch, blocked, etc.) | No explicit token file. Tones work well but are not documented. Missing neutral, info, muted variants. |
| Spacing | Implicit via CSS classes (`.studio-form-grid`, `.studio-guided-section`, `.stack-row`) | No spacing scale tokens. Hard to enforce consistent padding outside existing class names. |
| Typography | Implicit via semantic HTML + CSS | No type scale tokens. `panel-kicker`, `field-hint`, `inspector-copy` are functional but not a documented scale. |
| Borders / Radius | Implicit | Not tokenized. |
| Shadows / Elevation | Not present | `workspace-panel` has surface separation but no elevation token. |

**Recommendation**: Define `--color-tone-*`, `--space-*`, `--radius-*` CSS custom properties in `globals.css`. Keep the existing class-based API but have tokens as the source of truth.

### 3.2 Component Inventory

| Component | File | State | Variants | Docs | Issues |
|---|---|---|---|---|---|
| `StatusBadge` | `status-badge.tsx` | 5 tones | 1 | None | Size variant missing (compact for tables vs. default for badges) |
| `ValidationSummaryPanel` | `control-plane-primitives.tsx` | Live | 1 | None | Always visible even with 0 issues — wastes vertical space |
| `PublishReadinessPanel` | `control-plane-primitives.tsx` | Live | 1 | None | `lastUpdated` shows `nextAction` (wrong prop name on call site) |
| `MetricBlock` | `control-plane-primitives.tsx` | 5 tones | 1 | None | No trend/change indicator |
| `TableToolbar` | `control-plane-primitives.tsx` | Sticky opt | 1 | None | Filter + pagination mixed in same bar — should be two separate regions |
| `EmptyState` | `control-plane-primitives.tsx` | Live | 1 | None | No illustration slot |
| `StudioSubmitButton` | `studio-submit-button.tsx` | Live | 1 | None | Single shared button, no destructive-action variant |
| `MediaLibraryReorderBoard` | `media-library-reorder-board.tsx` | Live | 1 | None | 40-item cap, no virtual scroll |
| `MediaPickerParityModal` | `media-picker-parity-modal.tsx` | Live | 1 | None | Not reviewed — needs audit |
| `MediaUploadQueue` | `media-upload-queue.tsx` | Live | 1 | None | Not reviewed — needs audit |
| `SuperAdminNav` | `super-admin-nav.tsx` | Collapsed/expanded | 2 | None | localStorage read on first render (hydration mismatch risk) |

**Missing components** (compared to needs of Tour/Option studios):

- `TagChipInput` — for taxonomy tags, audience tags, style tags, seasonality tags
- `InlineRepeaterTable` — for pricing tiers, add-ons, booking questions, FAQs, itinerary
- `TimeSlotPicker` — for operating windows and time slot management
- `MediaPickerField` — visual thumbnail-based URL picker linked to media library
- `RichTextArea` — for long description, short description (currently raw textarea)
- `LanguageMultiSelect` — for guide/audio/written languages
- `ComboboxSelect` — for taxonomy fields with known values (tourType, activityType, etc.)
- `DateRangePicker` — for blackout dates, recurrence ranges
- `UnsavedChangesGuard` — browser unload warning + in-app navigation blocker
- `SectionCollapseShell` — collapsible studio section wrapper
- `ToastNotification` — success/error feedback (currently inline `form-alert` paragraphs)
- `DrawerPanel` — slide-in contextual panel for sub-editors

### 3.3 Pattern Inventory

| Pattern | Status | Issues |
|---|---|---|
| Section navigation (inline anchor links) | ✓ Present | Not sticky; loses context on deep scroll |
| Sticky action bar | ✓ Present | Shared between "Back" (destructive nav) and "Save" — no separation |
| Section status badges | ✓ Present | Status logic is `useMemo` in component — should be server-computed |
| Pipe-delimited textarea for structured data | ✗ Anti-pattern | Used for pricing tiers, FAQs, itinerary, meeting points, add-ons, questions, windows, blackouts |
| Validation summary | ✓ Present | Always visible; no conditional rendering on zero issues |
| Form feedback (flash messages) | Partial | Inline `<p>` only, no toast. Error state disappears on re-render |
| Breadcrumb navigation | ✗ Missing | Back links exist but no persistent breadcrumb trail |
| Keyboard shortcuts | Partial | Displayed in nav badges but not wired |
| Collaborative presence indicators | ✓ Present | `editor-session-presence.tsx` exists but integration unclear |

---

## 4. Tour Studio — Deep-Dive Audit & Enhancements

### 4.1 Current Structure

Tour Studio (`/catalog/tours/[tourId]`) is a single large `<form>` with 9 sections rendered sequentially:

```
Basics → Taxonomy → Media → Commercials → Logistics → Content → Quality → Preview → Publish
```

Section navigation is an inline `<nav>` with anchor links at the top. All sections are visible simultaneously; no collapsing, no gating.

### 4.2 Issue Register

#### TOUR-01 — Media section uses raw URL inputs (Critical)

**Current:** Hero image is a `<input type="url">`. Gallery is a `<textarea>` with one URL per line.  
**Impact:** No visual feedback. Operators can't verify image quality. No connection to the governed Media Library.  
**Fix:** Replace with `<MediaPickerField>` component. On click, open a modal/drawer backed by the existing media library browser. Support single select (hero) and multi-select (gallery). Show thumbnail previews of selected images inline in the field.

#### TOUR-02 — Pipe-delimited textareas for structured data (Critical)

**Current fields affected:**
- `bookingQuestions`: `question | required/optional` 
- `addons`: `label | price | per-person/one-time`
- `meetingPoints`: `address | instructions | lat | lng`
- `itineraryEntries`: `title | description | duration | type | lat | lng`
- `tags`, `audienceTags`, `travelStyleTags`, `seasonalityTags`, `activityBadges`: newline-separated strings

**Impact:** Error-prone data entry. Misplaced pipe characters silently corrupt data. No individual field validation. Cannot reorder, expand, or delete individual entries.  
**Fix (per field type):**
- **Tags/badges** → `<TagChipInput>` (type to add, click ×  to remove, drag to reorder)
- **Booking questions / Add-ons** → `<InlineRepeaterTable>` with typed columns. Each row is independently saveable. Row-level delete with confirmation.
- **Meeting points** → `<InlineRepeaterTable>` with address autocomplete and embedded map preview (or lat/lng fields with copy-paste support)
- **Itinerary entries** → `<InlineRepeaterTable>` with sortable rows (duration, stop type selector, optional coordinates)

#### TOUR-03 — Taxonomy fields use free-text where selects are needed (High)

**Current:** `tourType`, `activityType`, `experienceLevel`, `pickupClassification` are `<input type="text">`.  
**Impact:** Inconsistent values, typos, inability to filter or facet catalog by these fields.  
**Fix:** Populate these from a controlled vocabulary. Use `<ComboboxSelect>` (searchable dropdown with free-entry fallback for superadmin only). Controlled values should be managed in the Catalog admin section.

#### TOUR-04 — No section collapsing (Medium)

**Current:** All 9 sections are always visible. Total form height is 2,000+ pixels.  
**Fix:** Add `<SectionCollapseShell>` wrapper. Sections start in their natural open/closed state based on completion status: "blocked" sections open by default, "ready" sections collapsed but with a summary row visible. Include an "Expand all / Collapse all" control in the section nav header.

#### TOUR-05 — Single-form submit with no autosave (Critical)

**Current:** One `<StudioSubmitButton>` at the bottom of a 1,000-line form. Navigate away = lose all changes.  
**Fix:** See Section 8 (Edit Flow & Autosave Strategy). Per-section save is the minimum; full autosave with draft recovery is the target.

#### TOUR-06 — Section nav not sticky (Medium)

**Current:** The inline section nav (`studio-section-nav-inline`) scrolls away with the page header.  
**Fix:** Pin the section nav to the top of the content area (below the shell header) using `position: sticky; top: [shell-header-height]`. Add a scroll-spy that highlights the active section as the user scrolls.

#### TOUR-07 — SEO / Publish section contains non-publish fields (Medium)

**Current:** The Publish section mixes SEO meta fields (meta title, meta description, canonical slug, OG image, schema JSON, search snippet) with the `PublishReadinessPanel`. These are editable fields that should be their own section.  
**Fix:** Split into a dedicated "SEO" section between Content and Quality. Publish section becomes read-only readiness summary + action buttons only.

#### TOUR-08 — No link from Tour Studio to Option Studio (High)

**Current:** The Commercials section shows `options.length` as a count, but there's no direct action to create a new option or navigate to an existing option.  
**Fix:** In the Commercials section, render an `OptionSummaryList` — a compact card per option showing title, price, readiness score, status badge, and edit link. Include a "Add option" CTA that opens the Option Studio in a side panel or new page.

#### TOUR-09 — ValidationSummaryPanel renders even when clean (Low)

**Current:** `<ValidationSummaryPanel>` in Basics and Quality sections always renders, showing "No validation issues" when clean.  
**Fix:** Conditionally render only when `issues.length > 0`. Clean sections show nothing.

#### TOUR-10 — Language fields are separate textareas with no relationship (Medium)

**Current:** Guide languages, audio guide languages, and written guide languages are three separate textareas, each with one language code per line.  
**Fix:** Replace with `<LanguageCoverageMatrix>` — a table where rows are languages and columns are the three delivery modes (in-person, audio, written). Checkboxes at each intersection. Languages are added via typeahead.

### 4.3 Section Restructure Recommendation

The current 9-section structure mixes concerns. Proposed restructure:

| # | Section | Key Fields | Gate Logic |
|---|---|---|---|
| 1 | **Identity** | Title, slug, status, subtitle, reference code, duration | Title + status required to proceed |
| 2 | **Classification** | Category, destination, location, tour type, activity type, tags, badges | Category + location strongly recommended |
| 3 | **Media** | Hero image, gallery (visual picker), video, alt text | Hero image required for publish |
| 4 | **Options** | Option list summary, add option CTA | At least 1 active option with price > 0 required |
| 5 | **Logistics** | Meeting type, meeting points, pickup config, guide mode, languages, itinerary | Meeting point required |
| 6 | **Content** | Short/long description, highlights, inclusions, exclusions, FAQs, policies | 3+ highlights recommended |
| 7 | **Trust & Restrictions** | Important info, what to bring, not allowed, accessibility, age, weather | Soft warnings only |
| 8 | **SEO** | Meta title, description, canonical slug, OG image, schema JSON | Meta title recommended |
| 9 | **Publish** | Readiness score, blockers summary, lifecycle controls, release queue link | Read-only — no fields |

---

## 5. Option Studio — Deep-Dive Audit & Enhancements

### 5.1 Current Structure

Option Studio (`/catalog/options/[optionId]`) has 7 sections:

```
Identity → Availability Posture → Pricing Posture → Guest/Language/Time → Commercial Notes → Validation/Readiness → Preview/Publish
```

### 5.2 Issue Register

#### OPT-01 — Pipe-delimited textareas for complex schedule data (Critical)

**Current fields affected:**
- `pricingTiers`: `label | amount | kind | description`
- `operatingWindows`: `label | startTime | endTime | daysOfWeek | note`
- `blackoutDates`: `startDate | endDate | reason | scope`
- `slotOverrides`: `slot | capacity | note`
- `optionAddons`: `label | amount | pricingMode | description`
- `requiredQuestions`: `question | hint`
- `conditionalQuestions`: `question | condition`

**Impact:** Schedule data is the most critical correctness requirement for an OTA — a wrong blackout date or misconfigured time slot leads to bad bookings. Pipe-delimited text is unacceptable here.  
**Fix:** Each of these becomes a dedicated structured editor:

- **Pricing tiers** → `<PricingTierTable>`: columns Label, Amount, Kind (dropdown: adult/child/infant/group/private), Description. Rows are draggable to reorder. Auto-calculates implied discount when original price is present.
- **Operating windows** → `<OperatingWindowBuilder>`: visual day-of-week selector (checkboxes in a 7-column grid), time range pickers per window, label + note fields. Multiple windows displayed as named cards.
- **Blackout dates** → `<BlackoutDateRangeList>`: date range picker per entry, with reason (dropdown: Holiday/Maintenance/Weather/Special Event/Other) and scope (this option/all options).
- **Slot overrides** → `<SlotOverrideTable>`: time slot selector from existing time slots, capacity number, note.
- **Add-ons / questions** → `<InlineRepeaterTable>` as described in Tour Studio.

#### OPT-02 — Schedule timezone is a text input (High)

**Current:** `scheduleTimezone` is `<input type="text">`.  
**Fix:** Searchable timezone select using IANA timezone database. Prefix with a UTC offset indicator that updates dynamically.

#### OPT-03 — Recurrence days-of-week is a textarea (High)

**Current:** Comma-separated or newline-separated day names.  
**Fix:** Seven-checkbox day-of-week selector (Mon / Tue / Wed / Thu / Fri / Sat / Sun) with "Weekdays" and "Weekends" quick-select shortcuts.

#### OPT-04 — Languages is a textarea (Medium)

**Current:** One language per line.  
**Fix:** `<LanguageMultiSelect>` — typeahead against ISO 639-1 language codes with full language names displayed, tags-style chips layout.

#### OPT-05 — Time slots is a textarea (High)

**Current:** One time slot string per line.  
**Fix:** `<TimeSlotList>` — add time slots via a time picker (HH:MM). Display as chip list. Duration per slot optional. Cross-check against operating windows and show a warning if a time slot falls outside all windows.

#### OPT-06 — Pricing Posture section mixes price fields with policy overrides (Medium)

**Current:** Adult/child price, cancellation hours, meeting point note, pricing tiers, channel pricing override, and then 7 policy textarea fields all in one section.  
**Impact:** Cognitive overload. Policy fields (cancellation mode, weather policy, child policy, accessibility policy, late arrival, ID requirements, reschedule, private booking) need their own section.  
**Fix:** Split into two sections:
- **Pricing**: Prices, tiers, discount, channel override
- **Policies**: All policy override fields, using the existing inheritance model

#### OPT-07 — Conflicting `lastUpdated` label (Low)

**Current:** `PublishReadinessPanel` is called with `lastUpdated={option.nextAction}`. The `nextAction` field is an operator-facing action hint (e.g., "Awaiting review"), not a timestamp.  
**Fix:** Pass `option.updatedAt` or a formatted date to `lastUpdated`. Expose `nextAction` as a separate `hint` prop in the `PublishReadinessPanel`.

#### OPT-08 — No "back to tour" context breadcrumb in standalone route (Medium)

**Current:** When opening an option via `/catalog/options/[optionId]` (the standalone route), there is a `?tour=tourId` query param but no visible context of which tour this option belongs to.  
**Fix:** Read the `tourId` query param and render a breadcrumb: `Tours › [Tour Title] › [Option Title]`. Add a "Back to tour" sticky link.

#### OPT-09 — sectionStatus logic mixes data and display concerns (Low)

**Current:** `sectionStatus` is a `useMemo` inside the client component, recalculated on every render.  
**Fix:** Compute section readiness server-side in `getOptionStudioData()` and pass it as a prop. This allows the readiness data to be used in the tour's option list cards without requiring the full option form to be rendered.

### 5.3 Section Restructure Recommendation

| # | Section | Key Fields | Gate Logic |
|---|---|---|---|
| 1 | **Identity** | Internal label, title, type, status, sort order, description, flags | Title required |
| 2 | **Availability** | Recurrence (visual), operating windows (visual builder), blackout dates (date picker), timezone | At least one time slot or window defined |
| 3 | **Capacity** | Capacity mode, min/max guests, per-booking max, shared pool, slot overrides, waitlist | Capacity mode set |
| 4 | **Pricing** | Prices (adult/child/infant/original/discount), pricing type, tiers (table), channel override | Price > 0 required |
| 5 | **Policies** | Cancellation mode, cancel hours, refund tiers, weather/child/accessibility/late arrival/ID/reschedule policies | Inherit mode acceptable |
| 6 | **Guest & Languages** | Languages (multi-select), time slots (visual), greeting lang, booking questions, conditional questions | Language required |
| 7 | **Commercial** | Summary bullets, who it's for, variant label, difference from base, add-ons, CTA copy, badge override | 2+ summary bullets recommended |
| 8 | **Publish** | Readiness panel, release notes, manual overrides, meeting override, stock warning | Read-only summary + actions |

---

## 6. Studio Cross-Consistency Framework

A core issue is that Tour Studio and Option Studio evolved separately. They share no naming conventions, section organization logic, or component patterns for equivalent concepts.

### 6.1 Terminology Alignment

| Concept | Tour Studio (current) | Option Studio (current) | Proposed Unified Term |
|---|---|---|---|
| First section | Basics | Identity | **Identity** |
| Where tour lives in catalog | Taxonomy | (none) | **Classification** |
| Marketing flags / badges | (in Taxonomy) | (in Commercial) | **Merchandising** (subsection) |
| Price + variants | Commercials | Pricing Posture | **Pricing** |
| Policy fields | (in Quality) | (in Pricing Posture) | **Policies** |
| Schedule / time | Logistics (partial) | Availability Posture | **Availability** |
| Copy / narrative | Content | Commercial Notes | **Content** |
| QC / validation | Quality | Validation/Readiness | **Quality** |
| SEO meta | Publish | (none) | **SEO** (own section) |
| Final publish gate | Publish | Preview/Publish | **Publish** |

### 6.2 Required Section Pattern

Both studios should share a `<StudioSectionShell>` component:

```tsx
interface StudioSectionShellProps {
  id: string;
  title: string;
  description: string;
  status: 'ready' | 'watch' | 'blocked' | 'optional';
  required: boolean;           // shows "Required" vs "Optional" label
  locked?: boolean;            // true = section cannot be collapsed
  collapsible?: boolean;
  children: ReactNode;
  validation?: ValidationIssue[];
}
```

Rules:
- **Required + blocked**: section opens by default, cannot be collapsed until status is resolved.
- **Required + watch**: open by default, collapsible.
- **Required + ready**: collapsed by default with summary row shown.
- **Optional + any**: collapsed by default, "Optional" badge instead of StatusBadge.

### 6.3 Section Nav Sticky Pattern

Both studios should share a sticky section nav pattern:

```tsx
<StudioSectionNav
  sections={sections}
  sectionStatus={sectionStatus}
  sticky              // pins below shell header
  scrollSpy           // highlights current section
  completionPercent   // shows e.g. "6/9 sections ready"
/>
```

### 6.4 "Required Steps" Completion Model

Neither studio currently has a concept of "required steps before you can proceed." The platform has blockers that prevent publishing, but no guided sequencing that tells the operator *what to do next*.

**Proposed model (inspired by GYG and Airbnb):**

```
Publish is always available as a step in the nav.
Publish section renders a "What's left" checklist:
  ✓ Identity — Complete
  ✗ Media — Hero image missing [Fix ↗]
  ✓ Options — 2 options configured  
  ✓ Pricing — From $45
  ✗ Content — Highlights need 3+ items (currently 1) [Fix ↗]
  ✓ Quality — No blockers
```

Each item links directly to the specific section with a deep anchor. The Save/Publish button is disabled only if `blockers > 0`. Warnings allow publishing but show a confirmation dialog.

---

## 7. Media Library — Redesign Plan

### 7.1 Current Layout Issues

The current Media Library page (`/content-media/library`) stacks six major sections vertically:

1. Page header with metric strip
2. Sticky toolbar (search / filter / pagination / density)
3. Asset browser (grid) + inspector panel (2-col ✓)
4. Upload queue + usage references (2-col)
5. Reorder board + media picker modal (2-col) ← **far below browser**
6. Review queue (full inline edit forms per image) ← **massive vertical height**
7. Duplicate watch ← **at the very bottom**

**The review queue alone, with 10 items each having a full form, creates ~800px of vertical scroll per item.** The reorder board is disconnected from the browser (it's a separate section 2,000px below where assets are visible).

### 7.2 Proposed Architecture: Tab-Based Workspace

Replace the vertical accordion with a tabbed workspace. The sticky header and metric strip remain. Below that, a tab bar controls the active mode:

```
[ Browse & Inspect ] [ Upload ] [ Review Queue ] [ Duplicates ] [ Reorder ]
```

**Tab: Browse & Inspect** (default)  
Keep the existing 2-column layout (browser grid left, inspector panel right). The inspector panel shows the full asset detail, quality badges, and usage references. **Move the review form into the inspector panel** — when an asset is selected, the inspector shows its review form inline in the right rail, not as a separate row in a list. This eliminates the review queue's long vertical growth and makes review a zero-scroll, select-and-decide flow.

**Tab: Upload**  
Dedicated upload surface: drag-and-drop zone (large, prominent), URL bulk-import field, upload queue progress tracker. Shows upload history. No other UI competes for attention.

**Tab: Review Queue**  
A triage-optimized view: assets needing review shown in a masonry grid with quick-action buttons (Approve / Flag / Archive) directly on hover. For detailed review, click to open the inspector panel on the right. Keyboard-navigable (← → to move between assets, `a` to approve, `f` to flag). Batch select + batch action toolbar at top.

**Tab: Duplicates**  
Side-by-side comparison layout: duplicate pairs shown as 2-up cards. For each pair: both images, similarity score, usage counts, and "Keep left / Keep right / Keep both" actions.

**Tab: Reorder**  
The drag-and-drop reorder board as-is, but with thumbnail grid view (not list rows) for better visual scanning. Increase the 40-item cap or implement virtual scroll.

### 7.3 Asset Grid Density Improvements

The current browser grid has a `data-density` attribute on `.cp-media-browser-grid`. Enhance with:

- **Comfortable** (current default): larger thumbnails, all metadata visible
- **Compact**: smaller thumbnails, hover-only metadata  
- **Grid-only**: maximum grid density, no metadata below images
- **List**: full-width rows with large thumbnail, all metadata, inline quick-actions

### 7.4 Upload UX

**Current state:** `<MediaUploadQueue>` component exists but is positioned after the browser in a separate panel section.

**Proposed:** Upload is triggered from the asset browser toolbar (Upload button) or by dragging files anywhere onto the browser grid. A floating upload tray appears in the bottom-right (like a download manager), showing progress and previewing newly uploaded assets inline as they complete. New uploads appear in the browser grid immediately (optimistic UI with a "processing" state badge).

### 7.5 Inspector Panel Enhancement

Add to the inspector panel:

- **Crop preview**: Show how the asset looks cropped to hero ratio (16:9), card ratio (4:3), and vertical ratio (9:16). This makes `heroReady` / `verticalReady` judgments visually obvious.
- **Usage map**: Expand usage references into clickable links (e.g., "Tour: Eiffel Tower Night Walk → Hero image") so operators can see exactly where an image is deployed.
- **Replacement flow**: "Replace with another asset" button — opens the browser in selection mode; when the replacement is confirmed, all surfaces that used the old asset are updated.
- **Copy URL** button for quick access to the CDN URL.

### 7.6 Reorder Board: Drag-and-Drop Polish

Current issues:
- 40-item cap creates confusion when library is large.
- `Move up / Move down` buttons are redundant given drag support, but drag is not keyboard-accessible.
- No visual "drop zone" indicator during drag.

Fixes:
- Implement virtual scroll in the reorder board (react-virtual or similar).
- Keep `Move up / Move down` for keyboard/accessibility, but style them as icon buttons rather than text links.
- Add a `data-drag-over` CSS hook for the drop zone highlight.
- Show a rank number badge on each card while in reorder mode.

---

## 8. Edit Flow & Autosave Strategy

### 8.1 The Problem

Both studios have a single form with one submit action at the bottom. There is no autosave, no draft recovery, and no unsaved-changes protection. The sticky action bar places "Back to tours" immediately adjacent to "Save changes" — a mis-tap discards everything.

### 8.2 Tier-1: Unsaved Changes Guard (Implement First)

**Implementation:** Add a React `useBeforeUnload` hook and a Next.js `beforePopState` handler that triggers when the form has been modified (dirty state tracked via `onChange` on all fields).

On navigation away from a dirty form:
- Show a confirmation dialog: "You have unsaved changes. Save draft or discard?"
- Three buttons: **Save draft** (submits silently), **Discard changes** (navigates away), **Keep editing** (dismisses dialog)

**Sticky action bar separation:**  
```
[ Back to tours ]  ←  minimum 120px gap  →  [ Save studio changes (primary) ]
```

Or better: move the "Back to tours" link to the breadcrumb at the top of the page, removing it from the sticky bar entirely. The sticky bar should only contain the primary save action.

### 8.3 Tier-2: Per-Section Save

Change each section from part of a single form to an independently submittable unit. Each section gets its own `<form>` with a section-level submit button ("Save Basics", "Save Taxonomy", etc.).

**Implementation pattern:**
```tsx
<form action={updateTourSectionAction.bind(null, 'basics')} className="studio-section-form">
  {/* fields for this section only */}
  <div className="section-actions">
    <SectionSaveButton />
    <span className="section-status">Saved 2 minutes ago</span>
  </div>
</form>
```

This is the pattern Viator uses and it directly solves the "lost work on navigate" problem without requiring full autosave infrastructure.

### 8.4 Tier-3: Autosave with Draft Recovery

**Implementation approach:**

1. **Debounced autosave**: 2 seconds after the last keystroke in any field, silently persist the current form values to a `draft_sessions` table (or local IndexedDB as a fallback).
2. **Draft indicator**: Show a "Saving..." / "Saved" indicator in the sticky bar header area.
3. **Draft recovery on re-open**: If a user navigates back to an item with unsaved draft data, show a banner: "You have unsaved changes from [time]. Restore draft or discard?"

**Server action pattern:**
```ts
// actions.ts
export async function autosaveTourDraftAction(formData: FormData) {
  'use server';
  // Persist to draft_sessions without full validation
  // Returns { savedAt: Date }
}
```

### 8.5 Non-Closeable Editing Processes

Certain edit flows should be explicitly non-closeable (the user must complete or explicitly cancel). These include:

- **Creating a new option** from the tour's Options section
- **Configuring operating windows** (schedule changes affect live bookings)
- **Changing pricing tier structure** (impacts existing bookings in cart)
- **Publishing / changing lifecycle status**

For these, use a `<DrawerPanel>` that:
- Slides in from the right (like GYG's option creation flow)
- Has its own header with "Cancel" and "Save" buttons
- Shows a warning toast if the user tries to close it with unsaved changes
- Blocks the background page with an overlay

The drawer dismissal via ESC key should trigger the same unsaved-changes guard dialog.

---

## 9. Component Library Gaps & Additions

### 9.1 TagChipInput

**Purpose:** Replace newline-separated tag textareas for all taxonomy fields.

```tsx
interface TagChipInputProps {
  name: string;
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];     // from controlled vocabulary
  allowFreeEntry?: boolean;   // super-admin only
  maxTags?: number;
  placeholder?: string;
}
```

**Behavior:** Type to add (Enter or comma to confirm), click × to remove, drag to reorder. Shows available suggestions in a dropdown as the user types.

### 9.2 InlineRepeaterTable

**Purpose:** Replace all pipe-delimited textareas for structured lists (add-ons, questions, itinerary, pricing tiers, etc.)

```tsx
interface InlineRepeaterTableProps<T> {
  name: string;
  value: T[];
  onChange: (rows: T[]) => void;
  columns: ColumnDef<T>[];    // typed column definitions with field type
  sortable?: boolean;
  maxRows?: number;
  addLabel?: string;
  emptyMessage?: string;
}
```

Column types: `text`, `number`, `select`, `checkbox`, `time`, `date`, `textarea`. Rows are individually validated before the parent form is submitted.

### 9.3 MediaPickerField

**Purpose:** Replace URL text inputs in Tour Studio Media section.

```tsx
interface MediaPickerFieldProps {
  name: string;
  value: string | null;      // single URL for hero
  onChange: (url: string | null) => void;
  mode: 'single' | 'multi';
  filter?: MediaFilter;       // 'hero-ready', 'vertical-ready', etc.
  preview?: boolean;          // show thumbnail inline
}
```

Opens the existing media library browser in a modal/drawer. Selected asset URL is written back to the hidden form input.

### 9.4 OperatingWindowBuilder

**Purpose:** Replace the operating windows textarea in Option Studio.

```tsx
interface OperatingWindowBuilderProps {
  name: string;
  value: OperatingWindow[];
  onChange: (windows: OperatingWindow[]) => void;
  timezone: string;
}
```

Visual layout: rows per operating window, with a day-of-week grid (7 checkboxes), start/end time pickers, and a label field. "Add window" button appends a new row.

### 9.5 UnsavedChangesGuard

**Purpose:** Protect both studios from accidental data loss.

```tsx
// Hook
function useUnsavedChangesGuard(isDirty: boolean, onSave?: () => Promise<void>): void
```

Hooks into the browser `beforeunload` event and Next.js router events. When `isDirty` is true and the user attempts to navigate, shows a confirmation dialog.

### 9.6 ToastNotification

**Purpose:** Replace inline `<p className="form-alert">` feedback with a non-intrusive toast system.

```tsx
function useToast(): {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
}
```

Toasts appear in the bottom-right, stack up to 3, auto-dismiss after 4s (errors persist until dismissed). Accessible via `role="status"` and `aria-live="polite"`.

### 9.7 DrawerPanel

**Purpose:** Slide-in right panel for sub-editor flows (new option creation, operating window editor, blackout date configuration).

```tsx
interface DrawerPanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg';   // 380px / 560px / 720px
  preventClose?: boolean;        // when true: ESC and backdrop click show confirm dialog
}
```

### 9.8 SectionCollapseShell

**Purpose:** Consistent collapsible wrapper for all studio sections.

```tsx
interface SectionCollapseShellProps {
  id: string;
  title: string;
  status: SectionStatus;
  required?: boolean;
  defaultOpen?: boolean;
  summaryRow?: ReactNode;    // shown when collapsed (e.g. "3 tags, Category: Walking Tours")
  children: ReactNode;
  actions?: ReactNode;       // section-level save button
}
```

### 9.9 ValidationSummaryPanel Enhancement

Add conditional rendering (render nothing when `issues.length === 0`):

```tsx
// Before
<ValidationSummaryPanel title="Basics validation" issues={[]} />
// Renders: "No validation issues" — wasted space

// After
{issues.length > 0 && <ValidationSummaryPanel title="Basics validation" issues={issues} />}
// Or: add `hideWhenClean` prop to the component itself
```

---

## 10. Navigation & Information Architecture

### 10.1 Current Nav Issues

The `SuperAdminNav` (`super-admin-nav.tsx`) is solid in structure but has three issues:

1. **Hydration risk from localStorage**: The `loadOpenGroups()` function runs during SSR with a `typeof window === 'undefined'` check, but the default set passed to `useState` is only used server-side. Any mismatch causes a hydration error. Fix: initialize with the same static defaults server-side, apply localStorage in a `useEffect`.

2. **Shortcut badges displayed but not wired**: Nav items have `shortcut` strings displayed as badges but no global `keydown` handler intercepts them. Fix: add a `useEffect` in `SuperAdminShell` that registers shortcuts.

3. **No global search from nav**: The Command Menu (`super-admin-command-menu.tsx`) exists but its trigger is not visible in the nav. Fix: Add a visible "Search" entry at the top of the nav with the keyboard shortcut displayed, or a search icon button in the shell header.

### 10.2 Breadcrumb System

Currently missing. Add a `<Breadcrumb>` component that appears below the shell header:

```
Overview > Catalog > Tours > Eiffel Tower Night Walk > Edit
Overview > Catalog > Options > Sunset Option (Tour: Eiffel Tower Night Walk)
Content & Media > Library > Asset #abc123
```

This provides persistent location context that the current "Back to tours" link cannot.

### 10.3 Information Architecture Proposal

The current nav groups are well-structured. Minor changes:

```
Overview
  └── Dashboard

Catalog
  ├── Tours (tour list → tour studio)
  ├── Options (option list → option studio)
  ├── Categories
  ├── Destinations
  └── Locations

Content & Media
  ├── Media Library
  └── Reviews

Pricing & Inventory
  ├── Pricing Rules
  └── Availability

Merchandising
  ├── Homepage
  └── Collections

Bookings
  └── Booking Management

Governance
  ├── Releases
  ├── Feature Flags
  ├── Roles
  └── Audit Log

Settings
```

**New: Add "Supplier Portal" group for supplier-facing controls (see Section 11).**

### 10.4 Command Menu Enhancement

The existing `super-admin-command-menu.tsx` should be enhanced:

- **Recent items**: Last 5 tours/options visited
- **Quick actions**: "Create new tour", "Upload media", "Open release queue"
- **Status-aware search**: Show readiness score and status badge in search results for tours/options
- **Keyboard navigation**: Arrow keys to navigate results, Enter to open, Escape to close

---

## 11. Super-Admin vs Supplier Role Split

### 11.1 Current State

The platform is entirely super-admin-oriented. All fields, including internal labels, reference codes, automation flags, quality notes, and pipeline-specific configurations, are visible to a single role class. There is no supplier-facing view.

### 11.2 Role Differentiation Model

**Super-Admin view**: All current fields, plus internal audit trail, governance controls, supplier impersonation.

**Supplier view**: A restricted version of Tour Studio and Option Studio that hides:
- Internal title, reference code, admin flags
- OTA price (supplier should only set their net price; the platform manages markup)
- Debug/automation fields (qualityNotes, mediaTags, schemaPreview)
- Governance controls (lifecycle set by admin only)
- Channel pricing override (admin only)
- Shared pool key, oversell buffer (capacity config is admin territory)

**Supplier view shows additionally:**
- Booking conversion tips contextually (e.g., "Tours with 6+ photos get more bookings")
- A simpler readiness checklist in plain language
- "Request review" button instead of direct lifecycle change
- Help links for each section

### 11.3 Implementation Pattern

Use a `viewMode: 'super-admin' | 'supplier'` prop on both studio editor forms. Fields conditionally render based on the view mode:

```tsx
{viewMode === 'super-admin' && (
  <label className="field">
    <span>Reference code</span>
    <input type="text" name="referenceCode" ... />
  </label>
)}
```

The same form actions can handle both modes; the server-side action validates which fields the current session's role is permitted to write.

---

## 12. Implementation Phases & Priorities

### Phase 1 — Critical Safety & Data Integrity (Weeks 1–3)

Fixes that prevent data loss and data corruption:

| ID | Issue | Component | Effort |
|---|---|---|---|
| P1-01 | Add `UnsavedChangesGuard` to both studios | New component | M |
| P1-02 | Separate "Back" link from sticky save bar | Tour + Option Studio | S |
| P1-03 | Replace pricingTiers textarea with `InlineRepeaterTable` | Option Studio | L |
| P1-04 | Replace operatingWindows textarea with `OperatingWindowBuilder` | Option Studio | L |
| P1-05 | Replace blackoutDates textarea with `BlackoutDateRangeList` | Option Studio | M |
| P1-06 | Replace `bookingQuestions` and `addons` textareas | Tour + Option Studio | M |
| P1-07 | Fix `lastUpdated` / `nextAction` mismatch in `PublishReadinessPanel` | Option Studio | S |
| P1-08 | Fix nav localStorage hydration risk | `super-admin-nav.tsx` | S |
| P1-09 | Add `ToastNotification` system | New component | M |

### Phase 2 — Studio UX Consistency (Weeks 4–7)

Improve discoverability and operator efficiency:

| ID | Issue | Component | Effort |
|---|---|---|---|
| P2-01 | Make section nav sticky + add scroll-spy | Both studios | M |
| P2-02 | Implement `SectionCollapseShell` | New component | M |
| P2-03 | Replace tag textareas with `TagChipInput` | Tour Studio | M |
| P2-04 | Replace language textareas with `LanguageCoverageMatrix` | Tour Studio | M |
| P2-05 | Replace language textareas with `LanguageMultiSelect` | Option Studio | S |
| P2-06 | Replace days-of-week textarea with checkbox grid | Option Studio | S |
| P2-07 | Replace timezone text input with IANA select | Option Studio | S |
| P2-08 | Replace time slots textarea with `TimeSlotList` | Option Studio | M |
| P2-09 | Add "What's left" checklist to Publish section | Both studios | M |
| P2-10 | Add OptionSummaryList to Commercials section of Tour Studio | Tour Studio | M |
| P2-11 | Align section naming and structure (terminology unification) | Both studios | L |
| P2-12 | Split SEO fields from Publish section | Tour Studio | S |
| P2-13 | Split Policies from Pricing section | Option Studio | S |

### Phase 3 — Media Library Redesign (Weeks 6–9)

| ID | Issue | Component | Effort |
|---|---|---|---|
| P3-01 | Replace vertical stacking with tab-based workspace | Media Library page | L |
| P3-02 | Move review form into inspector panel | Media Library page | M |
| P3-03 | Add batch approve/flag/archive to review tab | Media Library page | M |
| P3-04 | Add crop preview (hero/card/vertical) to inspector | Inspector panel | M |
| P3-05 | Add duplicate pair comparison view | Duplicates tab | M |
| P3-06 | Implement floating upload tray | Upload UX | L |
| P3-07 | Add asset density modes (grid-only, list) | Browser grid | S |
| P3-08 | Virtual scroll in reorder board | Reorder board | M |
| P3-09 | Add MediaPickerField to Tour Studio media section | New component | L |

### Phase 4 — Media Picker in Studios (Weeks 8–10)

| ID | Issue | Component | Effort |
|---|---|---|---|
| P4-01 | Build `MediaPickerField` component | New component | L |
| P4-02 | Replace hero URL input with `MediaPickerField` | Tour Studio | S |
| P4-03 | Replace gallery textarea with multi-select `MediaPickerField` | Tour Studio | S |
| P4-04 | Replace OG image URL input with `MediaPickerField` | Tour Studio (SEO) | S |

### Phase 5 — Autosave & Draft Persistence (Weeks 9–12)

| ID | Issue | Component | Effort |
|---|---|---|---|
| P5-01 | Implement per-section form actions | Both studios | L |
| P5-02 | Add per-section "Saved N minutes ago" indicator | Both studios | S |
| P5-03 | Implement autosave debounce (draft_sessions table) | Server actions | L |
| P5-04 | Add draft recovery banner on re-open | Both studios | M |
| P5-05 | Implement `DrawerPanel` for sub-editors | New component | M |
| P5-06 | Move option creation to `DrawerPanel` within Tour Studio | Tour Studio | M |

### Phase 6 — Supplier Role & AI Assist (Weeks 12–16)

| ID | Issue | Component | Effort |
|---|---|---|---|
| P6-01 | Add `viewMode` prop to both studio forms | Both studios | M |
| P6-02 | Define supplier-visible field whitelist | Both studios | S |
| P6-03 | Build simplified supplier readiness checklist | Shared | M |
| P6-04 | Add "Request review" flow for suppliers | Supplier UI | M |
| P6-05 | Contextual conversion tips in supplier view | Supplier UI | M |
| P6-06 | AI-assisted content generation for descriptions/highlights | Content section | L |
| P6-07 | Add breadcrumb component | Shell | S |
| P6-08 | Wire keyboard shortcuts in command menu | Shell | M |

### Effort Key

`S` = Small (< 1 day), `M` = Medium (1–3 days), `L` = Large (3–7 days)

---

## Appendix A: Design Tokens — Proposed Additions

```css
/* globals.css additions */

/* Spacing scale */
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
--space-12: 48px;

/* Tone color tokens (extend existing data-tone system) */
--tone-ready-bg: hsl(142 71% 95%);
--tone-ready-fg: hsl(142 76% 28%);
--tone-ready-border: hsl(142 60% 75%);
--tone-watch-bg: hsl(43 96% 95%);
--tone-watch-fg: hsl(43 92% 30%);
--tone-watch-border: hsl(43 80% 70%);
--tone-blocked-bg: hsl(0 86% 97%);
--tone-blocked-fg: hsl(0 84% 40%);
--tone-blocked-border: hsl(0 72% 75%);
--tone-info-bg: hsl(210 100% 96%);
--tone-info-fg: hsl(210 100% 36%);

/* Border radius */
--radius-sm: 4px;
--radius-md: 6px;
--radius-lg: 10px;
--radius-xl: 16px;
--radius-full: 9999px;

/* Elevation */
--shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.05);

/* Animation */
--duration-fast: 100ms;
--duration-normal: 200ms;
--duration-slow: 300ms;
--easing-default: cubic-bezier(0.4, 0, 0.2, 1);
--easing-enter: cubic-bezier(0, 0, 0.2, 1);
--easing-exit: cubic-bezier(0.4, 0, 1, 1);
```

---

## Appendix B: Pipe-Delimited Field Migration Reference

| Field | Current Format | Replacement Component | Priority |
|---|---|---|---|
| `pricingTiers` (Option) | `label \| amount \| kind \| desc` | `PricingTierTable` (InlineRepeaterTable) | P1 |
| `operatingWindows` (Option) | `label \| start \| end \| days \| note` | `OperatingWindowBuilder` | P1 |
| `blackoutDates` (Option) | `start \| end \| reason \| scope` | `BlackoutDateRangeList` | P1 |
| `slotOverrides` (Option) | `slot \| capacity \| note` | `SlotOverrideTable` | P2 |
| `optionAddons` (Option) | `label \| amount \| pricingMode \| desc` | `InlineRepeaterTable` | P1 |
| `requiredQuestions` (Option) | `question \| hint` | `InlineRepeaterTable` | P1 |
| `conditionalQuestions` (Option) | `question \| condition` | `InlineRepeaterTable` | P1 |
| `bookingQuestions` (Tour) | `question \| required/optional` | `InlineRepeaterTable` | P1 |
| `addons` (Tour) | `label \| price \| per-person/one-time` | `InlineRepeaterTable` | P1 |
| `meetingPoints` (Tour) | `address \| instructions \| lat \| lng` | `InlineRepeaterTable` + map | P2 |
| `itineraryEntries` (Tour) | `title \| desc \| duration \| type \| lat \| lng` | `InlineRepeaterTable` | P2 |
| `faqEntries` (Tour) | `question \| answer` | `InlineRepeaterTable` | P2 |
| `tags` (Tour) | newline-separated | `TagChipInput` | P2 |
| `audienceTags` (Tour) | newline-separated | `TagChipInput` | P2 |
| `travelStyleTags` (Tour) | newline-separated | `TagChipInput` | P2 |
| `seasonalityTags` (Tour) | newline-separated | `TagChipInput` | P2 |
| `activityBadges` (Tour) | newline-separated | `TagChipInput` | P2 |
| `guideLanguages` (Tour) | newline-separated | `LanguageCoverageMatrix` | P2 |
| `languages` (Option) | newline-separated | `LanguageMultiSelect` | P2 |
| `timeSlots` (Option) | newline-separated | `TimeSlotList` | P2 |
| `gallery` (Tour) | newline-separated URLs | `MediaPickerField` (multi) | P4 |
| `mainImage` (Tour) | URL text input | `MediaPickerField` (single) | P4 |

---

## Appendix C: Accessibility Checklist

All new components must meet WCAG 2.1 AA:

- `TagChipInput`: chips have `role="listitem"`, delete button has `aria-label="Remove [tag]"`, input has `aria-label` and `aria-describedby` for helper text.
- `InlineRepeaterTable`: uses `<table>` with proper `<th scope="col">` headers, row delete confirms with `aria-label`, drag handles have keyboard equivalents.
- `DrawerPanel`: traps focus when open, restores focus to trigger on close, `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- `ToastNotification`: `role="status"` for info/success, `role="alert"` for errors, positioned outside main content flow.
- `SectionCollapseShell`: collapse button has `aria-expanded`, controlled content has corresponding `id`.
- `OperatingWindowBuilder`: day-of-week checkboxes in a `<fieldset>` with `<legend>`, time inputs labeled.
- `UnsavedChangesGuard` dialog: `role="alertdialog"`, focus moves to "Keep editing" button on open.

---

*End of document. Total: 12 sections, 6 implementation phases, 60+ specific issue remediation items.*

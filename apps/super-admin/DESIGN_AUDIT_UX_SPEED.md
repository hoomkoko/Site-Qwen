# SeaLand Super Admin — UX Speed & Power-User Efficiency Audit

> **Focus:** How fast can a super-admin get things done? This report audits every friction point, proposes collapsible/dropdown/keyboard patterns, and designs a full "rapid operations" layer on top of the existing UI — without breaking the current visual language.
>
> **Reference:** Screenshots of Overview (posture) and Tour Catalog Workspace reviewed. Full codebase read.  
> **Context:** SeaLand is the sole OTA + supplier. The super-admin team is small and high-trust. Speed matters more than error-proofing at every step.

---

## Table of Contents

1. [Speed Audit Overview](#1-speed-audit-overview)
2. [Keyboard Shortcut Architecture](#2-keyboard-shortcut-architecture)
3. [Toolbar & Global Navigation Speed](#3-toolbar--global-navigation-speed)
4. [Sidebar: Collapsible Groups & Quick-Jump](#4-sidebar-collapsible-groups--quick-jump)
5. [Overview Dashboard: Dense Action Layer](#5-overview-dashboard-dense-action-layer)
6. [Catalog Workspace: Rapid Triage Mode](#6-catalog-workspace-rapid-triage-mode)
7. [Release Management: One-Screen Decisions](#7-release-management-one-screen-decisions)
8. [Studio Forms: Progressive Disclosure & Jump Navigation](#8-studio-forms-progressive-disclosure--jump-navigation)
9. [Command Palette: Power-User Redesign](#9-command-palette-power-user-redesign)
10. [Cross-Page Quick Actions & Context Menus](#10-cross-page-quick-actions--context-menus)
11. [Speed-Optimised CSS Patterns](#11-speed-optimised-css-patterns)
12. [Implementation Roadmap (Speed Layer)](#12-implementation-roadmap-speed-layer)

---

## 1. Speed Audit Overview

### Current Time-to-Action Measurements (estimated clicks/keystrokes)

| Task | Current Steps | Target Steps | Bottleneck |
|------|--------------|-------------|------------|
| Navigate to a specific tour | 3+ (sidebar → catalog → click row) | 1 (Cmd+K → type name → Enter) | Command palette lacks instant-open |
| Change a tour's QA status | 5+ (sidebar → catalog → open studio → scroll to status → save) | 2 (hover quick-action → select status) | No inline status change |
| Publish a release in the queue | 4+ (releases page → find item → click approve → confirm) | 1 (keyboard shortcut on focused row) | No row-level keyboard actions |
| Check if a specific tour is ready | 3+ (catalog → find tour → read inspector) | 1 (Cmd+K → tour name → see readiness inline) | Command palette shows no metadata |
| Bulk-approve review queue | 2 (releases page → batch approve button) | 1 (keyboard shortcut) | ✅ Already close — just needs hotkey |
| Open the first QA-blocked tour | 3+ (catalog → filter QA-blocked → click studio) | 2 (Cmd+K → "blocked" → Enter) | Good if command palette is enhanced |
| Jump to a page from anywhere | 3+ (sidebar scroll → find group → click) | 1 (keyboard shortcut or Cmd+K) | Command palette not always open |

### Root Causes of Slowness

1. **Every action requires full-page navigation** — there are almost no inline/hover/dropdown shortcuts
2. **The command palette requires you to know it exists** — no visible shortcut hint in the toolbar
3. **The inspector panel is passive** — it shows info but has only 3 static links, no inline actions
4. **The releases page is a very long scroll** — 4+ sections stacked vertically with no sticky section nav
5. **Tour rows are wide but action-poor** — 4 action buttons shown but none for the most common operations (change status, assign, schedule)
6. **Sidebar navigation has no collapse** — all groups are always visible, requiring scroll on small screens
7. **No "recent items" or "pinned" quick-access** — every session starts fresh

---

## 2. Keyboard Shortcut Architecture

### 2.1 Full Shortcut Map

Define a comprehensive, non-conflicting keyboard shortcut system. Display it in a `?` help overlay.

```
GLOBAL SHORTCUTS
────────────────────────────────────────────────
Cmd/Ctrl + K       Open command palette
/                  Focus command palette (when not in input)
?                  Open shortcut reference overlay
Esc                Close any panel / popover / overlay

NAVIGATION (prefix: G = Go to)
────────────────────────────────────────────────
G then O           Go to Overview (posture)
G then T           Go to Tour catalog
G then R           Go to Releases
G then A           Go to Audit log
G then S           Go to Settings
G then M           Go to Merchandising → Homepage
G then P           Go to Pricing rules

CATALOG LIST (when tour catalog is active)
────────────────────────────────────────────────
↑ / ↓              Move focus between tour rows
Enter              Open selected tour in inspector (right panel)
O or Shift+Enter   Open selected tour in full studio
Space              Toggle select for bulk action
F                  Focus/cycle filter pills
C                  Clear all active filters
N                  New tour (navigate to /catalog/tours/new)

INSPECTOR PANEL (when a tour row is selected)
────────────────────────────────────────────────
Shift+O            Open tour studio
Shift+P            Open preview
Shift+X            Open options studio

RELEASES PAGE
────────────────────────────────────────────────
B                  Batch approve review queue (focus + confirm)
Shift+R            Run scheduled releases

FORM / STUDIO
────────────────────────────────────────────────
Cmd/Ctrl + S       Save form (trigger submit)
Cmd/Ctrl + Enter   Save + return to list
Cmd/Ctrl + Z       (Reserved for undo — future)
Tab                Move to next field
Shift+Tab          Move to previous field
```

### 2.2 Global Key Handler Architecture

All non-input shortcuts should be handled in a single `useGlobalKeyboard` hook, registered once in `SuperAdminShell`:

```tsx
// /src/hooks/use-global-keyboard.ts
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const NAVIGATION_MAP: Record<string, string> = {
  o: '/overview',
  t: '/catalog/tours',
  r: '/releases',
  a: '/governance/audit',
  s: '/settings',
  m: '/merchandising/homepage',
  p: '/pricing-inventory/pricing-rules',
};

export function useGlobalKeyboard() {
  const router = useRouter();
  
  useEffect(() => {
    let gPressed = false;
    let gTimer: ReturnType<typeof setTimeout>;
    
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const inInput = ['INPUT','TEXTAREA','SELECT'].includes(target.tagName) || target.isContentEditable;
      
      if (event.key === '?' && !inInput) {
        // Open shortcut overlay
        document.dispatchEvent(new CustomEvent('shortcut-overlay:open'));
        return;
      }
      
      // G+letter navigation
      if (event.key.toLowerCase() === 'g' && !inInput && !event.ctrlKey && !event.metaKey) {
        gPressed = true;
        clearTimeout(gTimer);
        gTimer = setTimeout(() => { gPressed = false; }, 1200);
        return;
      }
      
      if (gPressed && !inInput) {
        const destination = NAVIGATION_MAP[event.key.toLowerCase()];
        if (destination) {
          event.preventDefault();
          gPressed = false;
          router.push(destination);
        }
      }
      
      // Cmd+S to save active form
      if ((event.ctrlKey || event.metaKey) && event.key === 's') {
        const activeForm = document.querySelector<HTMLFormElement>('.studio-form');
        if (activeForm) {
          event.preventDefault();
          activeForm.querySelector<HTMLButtonElement>('[type="submit"]')?.click();
        }
      }
    };
    
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(gTimer);
    };
  }, [router]);
}
```

### 2.3 Shortcut Reference Overlay

Add a `?` shortcut overlay component rendered at shell level:

```tsx
// Triggered by '?' keypress — renders as a popover with all shortcuts
// Displays the table above in a readable two-column layout
// Uses native popover API: <div popover="auto" id="shortcut-overlay">
```

The overlay should be triggered from both the keyboard shortcut and a visible `?` icon button in the toolbar. This is how GYG and GitHub admin surfaces make shortcuts discoverable.

---

## 3. Toolbar & Global Navigation Speed

### 3.1 Current State (from screenshot)

The toolbar shows (left to right):
- `SEALAND SUPER ADMIN PLATFORM | Catalog, release, and governance control plane` (copy block)
- Search input (min-width: 380px)
- `Command menu` button
- `New tour` + `Review tours` links
- `Production` badge
- `Notifications 3` link
- `Master Admin` badge
- `Open tour catalog` link

**Problems for speed:**
- Command menu button text "Command menu" gives no hint about the keyboard shortcut
- The `?` shortcut help doesn't exist anywhere
- "Notifications 3" doesn't tell you what the 3 notifications are without navigating
- "Open tour catalog" is a duplicate of the sidebar Tours link — wastes prime real estate

### 3.2 Redesigned Toolbar for Speed

**Left cluster (persistent context):**
```
[SeaLand Control]  [Breadcrumb: Catalog › Tours]   [Production ▾]
```

**Center (contextual search — moves per page):**
```
[🔍 Search tours, cities, categories...    ] [Search]
```

**Right cluster (global actions):**
```
[⌘K  Command menu] [?] [🔔 3] [+ New ▾] [Master Admin ▾]
```

Changes:
- Command menu button shows `⌘K` shortcut prominently → makes shortcuts discoverable
- `?` button opens shortcut reference overlay
- `🔔 3` is a notification bell with badge → clicking opens a slide-in notifications drawer (see §3.3)
- `+ New ▾` is a dropdown with all quick-create actions (New tour, New option, New collection, etc.)
- `Master Admin` becomes a proper user avatar button with dropdown

### 3.3 Notification Drawer (Slide-In Panel)

Instead of navigating to `/releases` just to see notifications, add a slide-in drawer:

```tsx
// Triggered by notification bell click
// Uses CSS: transform: translateX(100%) → translateX(0) on open
// Contains:
// - Recent release queue items (5 most recent)
// - Each item has inline approve/reject buttons
// - "View all releases →" footer link
// Width: 360px, full height, z-index above content
```

This pattern is used by Klook and GYG admin — the release queue should be accessible without leaving the current page.

```css
.notification-drawer {
  position: fixed;
  top: 0;
  right: 0;
  width: 360px;
  height: 100dvh;
  background: var(--panel-strong);
  border-left: 1px solid var(--line);
  box-shadow: -8px 0 24px rgba(16,32,48,0.12);
  transform: translateX(100%);
  transition: transform 280ms cubic-bezier(0.2, 0.7, 0.2, 1);
  z-index: 50;
  overflow-y: auto;
}

.notification-drawer[data-open='true'] {
  transform: translateX(0);
}
```

---

## 4. Sidebar: Collapsible Groups & Quick-Jump

### 4.1 Current State

The sidebar has 7 fixed navigation groups: Workspace, Catalog, Content & Media, Merchandising, Pricing & Inventory, Governance, Platform — always expanded, no collapse.

At typical laptop resolution (1280×800), the sidebar requires scrolling to see all groups.

### 4.2 Collapsible Navigation Groups

Make each group collapsible with a persistent collapsed state (stored in `localStorage` or a cookie):

```tsx
// In super-admin-nav.tsx
// Each group becomes a controlled details element with memory

function NavGroup({ group, defaultOpen = true }: { group: NavGroup; defaultOpen?: boolean }) {
  const storageKey = `nav-group-${group.title.toLowerCase().replace(/\s+/g, '-')}`;
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window === 'undefined') return defaultOpen;
    const stored = localStorage.getItem(storageKey);
    return stored !== null ? stored === 'true' : defaultOpen;
  });
  
  return (
    <section className="control-nav-group">
      <button 
        className="control-nav-title control-nav-title--toggle"
        onClick={() => { 
          const next = !isOpen; 
          setIsOpen(next);
          localStorage.setItem(storageKey, String(next)); 
        }}
        aria-expanded={isOpen}
      >
        <span>{group.title}</span>
        <span className="nav-chevron" aria-hidden="true">{isOpen ? '▴' : '▾'}</span>
      </button>
      
      {isOpen && (
        <div className="control-nav-list">
          {group.items.map(...)}
        </div>
      )}
    </section>
  );
}
```

**CSS for the toggle:**
```css
.control-nav-title--toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  background: transparent;
  border: 0;
  padding: 4px 10px;
  cursor: pointer;
  color: rgba(255, 250, 244, 0.46);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.nav-chevron {
  font-size: 0.6rem;
  transition: transform 180ms ease;
}
```

### 4.3 Sidebar "Jump to" Footer

Add a compact jump bar at the bottom of the nav (above the profile section):

```tsx
<div className="sidebar-jump-bar">
  <button 
    onClick={() => openCommandPalette()}
    className="sidebar-jump-trigger"
    aria-keyshortcuts="Meta+K"
  >
    <span>Jump to…</span>
    <kbd>⌘K</kbd>
  </button>
</div>
```

```css
.sidebar-jump-bar {
  padding: 8px 10px;
}

.sidebar-jump-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 7px 10px;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 10px;
  background: rgba(255,255,255,0.04);
  color: rgba(255,250,244,0.64);
  font-size: 0.82rem;
  cursor: pointer;
}

kbd {
  font-size: 0.72rem;
  padding: 2px 5px;
  border: 1px solid rgba(255,255,255,0.16);
  border-radius: 4px;
  background: rgba(255,255,255,0.06);
  font-family: inherit;
}
```

This pattern is used by Linear, Notion, and GitHub admin to make the keyboard shortcut permanently visible and clickable.

### 4.4 Sidebar Active Group Auto-Expand

When navigating via URL directly (e.g., pasting a link), the relevant nav group should auto-expand. Currently, all groups are static. Add logic to expand the group containing the active link:

```tsx
// In NavGroup component
useEffect(() => {
  const hasActiveChild = group.items.some(item => isActive(pathname, item.href, item.match));
  if (hasActiveChild) setIsOpen(true);
}, [pathname]);
```

---

## 5. Overview Dashboard: Dense Action Layer

### 5.1 Current State (from screenshot)

The dashboard has:
- 4 KPI tiles (Validated tours: 1, QA blockers: 8, Release queue: 3, Recent audit: 4)
- 3 panels: Release focus, Catalog watchlist, Audit pulse
- Items in panels are view-only stack-rows with no inline actions

**The bottleneck:** You can *see* that "QA blockers: 8" but you have to navigate to the catalog, filter, and then take action. Every dashboard item is a dead end.

### 5.2 Actionable KPI Tiles

Make each metric tile clickable and show a hover state with a primary action:

```tsx
<Link href="/catalog/tours?status=qa-blocked" className="metric-tile metric-tile--actionable">
  <span>QA blockers</span>
  <strong>{blockedCount}</strong>
  <small>Require super-admin intervention before publish</small>
  <span className="metric-tile-cta" aria-hidden="true">View all →</span>
</Link>
```

```css
.metric-tile--actionable {
  cursor: pointer;
  text-decoration: none;
  position: relative;
  overflow: hidden;
}

.metric-tile--actionable:hover {
  border-color: rgba(179, 104, 65, 0.3);
  background: rgba(255,255,255,0.96);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(16,32,48,0.08);
}

.metric-tile-cta {
  display: none;
  color: var(--accent);
  font-size: 0.78rem;
  font-weight: 600;
}

.metric-tile--actionable:hover .metric-tile-cta {
  display: block;
}
```

### 5.3 Inline Actions on Dashboard Stack-Rows

The "Release focus" panel shows queue items but offers no action. Add a quick-action dropdown to each row:

```tsx
// For each item in releaseQueue on the dashboard
<div className="stack-row">
  <div className="stack-row-copy">
    <strong>{item.title}</strong>
    <span>{item.entity} · {item.owner} · {item.window}</span>
  </div>
  <div className="stack-row-meta">
    <StatusBadge tone={item.state}>{item.state}</StatusBadge>
    <small>{item.note}</small>
    
    {/* Quick action dropdown — new addition */}
    <details className="row-action-menu">
      <summary className="panel-link" aria-label={`Actions for ${item.title}`}>
        ···
      </summary>
      <div className="row-action-popover">
        <Link href={`/catalog/tours/${item.tourId}`} className="row-action-item">Open studio</Link>
        <form action={approveReleaseAction}>
          <input type="hidden" name="id" value={item.id} />
          <button className="row-action-item row-action-item--positive">Approve</button>
        </form>
        <form action={rejectReleaseAction}>
          <input type="hidden" name="id" value={item.id} />
          <button className="row-action-item row-action-item--danger">Reject</button>
        </form>
      </div>
    </details>
  </div>
</div>
```

```css
.row-action-menu {
  position: relative;
}

.row-action-menu summary {
  list-style: none;
  padding: 2px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.row-action-popover {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 20;
  min-width: 160px;
  padding: 6px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel-strong);
  box-shadow: var(--shadow);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.row-action-item {
  display: block;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--ink);
  font-size: 0.85rem;
  text-align: left;
  cursor: pointer;
  text-decoration: none;
}

.row-action-item:hover { background: rgba(16,32,48,0.05); }
.row-action-item--positive { color: var(--positive); }
.row-action-item--danger { color: var(--danger); }
```

### 5.4 Dashboard "Focus Mode" Toggle

Add a top-right toggle on the dashboard that switches between:
- **Posture view** (current — overview of all metrics)
- **Action queue** (a single linear list of everything needing a decision today, ordered by urgency)

```tsx
// URL param: ?mode=action
// In action mode, render a single flat list sorted by:
// 1. QA blockers (critical first)
// 2. Release queue - review state
// 3. Release queue - scheduled (approaching windows)
// 4. Tours missing hero media
// Each item has inline approve/reject/open actions
```

This mirrors Viator's "Today's tasks" pattern — a zero-click action queue.

---

## 6. Catalog Workspace: Rapid Triage Mode

### 6.1 Current State (from screenshot)

The catalog workspace is already well-structured. The screenshots show:
- Checkbox per row ("Select for bulk action") ✅
- "Run bulk action" dropdown ✅
- Inspector panel on the right ✅
- Readiness meter ✅
- Missing-content indicators ✅
- Open studio / Duplicate / Archive per-row buttons ✅

**What's still slow:**
- The bulk action form only has archive/unarchive/mark-draft/mark-active — no approve, no publish
- Row actions are always visible, adding visual noise even when not in use
- The inspector panel has only 3 links — no direct actions
- No row-level keyboard navigation (↑↓ keys)
- Clicking a row requires navigating back to the URL to select it (no arrow key selection)
- The search form requires a full page reload on submit

### 6.2 Row-Level Keyboard Navigation

Enhance tour rows to support keyboard focus and arrow navigation. Since these are server-rendered, attach a client-side progressive enhancement:

```tsx
// /src/components/workspace/catalog-keyboard-nav.tsx
'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export function CatalogKeyboardNav() {
  const router = useRouter();
  
  useEffect(() => {
    const rows = () => Array.from(document.querySelectorAll<HTMLElement>('.tour-row'));
    let focusedIndex = -1;
    
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const inInput = ['INPUT','TEXTAREA','SELECT'].includes(target.tagName);
      if (inInput) return;
      
      const tourRows = rows();
      if (!tourRows.length) return;
      
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        focusedIndex = Math.min(focusedIndex + 1, tourRows.length - 1);
        tourRows[focusedIndex]?.focus();
      }
      
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        focusedIndex = Math.max(focusedIndex - 1, 0);
        tourRows[focusedIndex]?.focus();
      }
      
      if (event.key === 'Enter' && focusedIndex >= 0) {
        // Select/open inspector — click the row link
        tourRows[focusedIndex]?.querySelector('a')?.click();
      }
      
      if (event.key === 'o' && focusedIndex >= 0) {
        // Open studio directly
        const studioLink = tourRows[focusedIndex]?.querySelector<HTMLAnchorElement>('.control-primary-link');
        if (studioLink) router.push(studioLink.href);
      }
      
      if (event.key === ' ' && focusedIndex >= 0) {
        event.preventDefault();
        // Toggle checkbox
        const checkbox = tourRows[focusedIndex]?.querySelector<HTMLInputElement>('[type="checkbox"]');
        if (checkbox) {
          checkbox.checked = !checkbox.checked;
          checkbox.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    };
    
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);
  
  return null; // Behavior-only component
}
```

Add `tabIndex={0}` to `.tour-row` elements and add CSS:
```css
.tour-row:focus {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
```

### 6.3 Progressive Row Actions (Hover-Reveal)

Currently the 4 action buttons (Select, Open studio, Duplicate, Archive) are always visible, which makes rows visually dense. Switch to hover-reveal with focus fallback:

```css
/* Default: actions hidden */
.inspector-actions {
  display: flex;
  gap: 8px;
  max-height: 0;
  overflow: hidden;
  opacity: 0;
  transition: max-height 180ms ease, opacity 180ms ease;
}

/* Show on row hover OR when row has focus-within */
.tour-row:hover .inspector-actions,
.tour-row:focus-within .inspector-actions,
.tour-row[data-selected='true'] .inspector-actions {
  max-height: 48px;
  opacity: 1;
}
```

This matches how GYG and Klook admin surfaces handle row-level actions — they appear contextually, keeping the list scannable.

### 6.4 Expanded Bulk Actions

The current bulk action select has: archive, unarchive, mark-draft, mark-active.

Add the operations that actually matter at speed:

```tsx
<select name="action">
  <option value="archive">Archive selected</option>
  <option value="unarchive">Unarchive selected</option>
  <optgroup label="Status changes">
    <option value="mark-draft">→ Draft</option>
    <option value="mark-active">→ Active</option>
    <option value="mark-validated">→ Validated</option>
  </optgroup>
  <optgroup label="Release actions">
    <option value="submit-for-review">Submit for review</option>
    <option value="approve-batch">Approve batch</option>
    <option value="schedule-release">Schedule release</option>
  </optgroup>
  <optgroup label="Assign">
    <option value="assign-owner">Assign owner…</option>
  </optgroup>
</select>
```

### 6.5 Inspector Panel: Action-First Redesign

The inspector currently shows: release context, publish safety, highlights, missing-content — then 3 links at the bottom.

Restructure to put **actions at the top**, information below:

```tsx
<aside className="workspace-panel inspector-panel">
  {/* 1. Identity */}
  <div className="panel-head">
    <div>
      <span className="panel-kicker">Inspector</span>
      <h2>{selectedTour.title}</h2>
    </div>
    <StatusBadge tone={selectedTour.lifecycle}>{selectedTour.lifecycle}</StatusBadge>
  </div>

  {/* 2. PRIMARY ACTIONS — top position, always visible */}
  <div className="inspector-actions inspector-actions--primary">
    <Link href={`/catalog/tours/${selectedTour.id}`} className="control-primary-link">
      Open studio
    </Link>
    <Link href={`/catalog/tours/${selectedTour.id}/preview`} className="control-secondary-link">
      Preview
    </Link>
    <Link href={`/catalog/options?tour=${selectedTour.id}`} className="control-secondary-link">
      Options
    </Link>
    
    {/* Quick status change — new addition */}
    <details className="row-action-menu" style={{ flex: 1 }}>
      <summary className="control-ghost-button">Change status ▾</summary>
      <div className="row-action-popover">
        <form action={updateTourStatusAction}>
          <input type="hidden" name="tourId" value={selectedTour.id} />
          {['draft', 'validated', 'qa-blocked'].map(status => (
            <button key={status} name="status" value={status} className="row-action-item">
              → {status}
            </button>
          ))}
        </form>
      </div>
    </details>
  </div>

  {/* 3. Next action guidance */}
  <p className="inspector-copy">{selectedTour.nextAction}</p>

  {/* 4. Collapsible detail sections */}
  <details className="inspector-section-toggle" open>
    <summary>Release context</summary>
    {/* readiness grid */}
  </details>

  <details className="inspector-section-toggle">
    <summary>Publish safety</summary>
    {/* publish facts */}
  </details>

  <details className="inspector-section-toggle">
    <summary>
      Missing content
      {selectedTour.missingIndicators.length > 0 && (
        <span className="section-badge section-badge--danger">
          {selectedTour.missingIndicators.length}
        </span>
      )}
    </summary>
    {/* missing indicators list */}
  </details>
</aside>
```

```css
.inspector-section-toggle {
  border-top: 1px solid var(--line);
  padding-top: 10px;
  margin-top: 4px;
}

.inspector-section-toggle > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  color: var(--muted);
  font-size: 0.79rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  list-style: none;
  padding: 4px 0 8px;
  user-select: none;
}

.inspector-section-toggle[open] > summary {
  color: var(--ink);
}

.section-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 700;
}

.section-badge--danger {
  background: var(--danger-soft);
  color: var(--danger);
}
```

### 6.6 Live Search (Replace Full-Page Reload)

The catalog search form currently does a full-page navigation on submit. For speed, convert to a client-side URL update:

```tsx
// Replace the <form action="/catalog/tours"> pattern with:
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

export function CatalogSearchForm({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const searchParams = useSearchParams();
  
  return (
    <form 
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const query = data.get('query') as string;
        const params = new URLSearchParams(searchParams.toString());
        params.set('query', query);
        startTransition(() => router.push(`/catalog/tours?${params}`));
      }}
      className="catalog-search-form"
    >
      <input
        type="text"
        name="query"
        defaultValue={defaultValue}
        placeholder="Search tours, cities, categories, publish posture"
        aria-label="Search tour catalog"
      />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Searching…' : 'Search'}
      </button>
    </form>
  );
}
```

This uses Next.js `useTransition` for non-blocking navigation updates — the page updates without a full reload.

---

## 7. Release Management: One-Screen Decisions

### 7.1 Current State

The releases page is the heaviest page in the admin. It contains (vertically stacked):
1. Filter strip (search + 3 selects + 2 buttons + run scheduled form)
2. Governance filter presets
3. 4 KPI metric tiles
4. 3-column release lane grid
5. Queue panel (filteredLiveQueue items)
6. Persistent releases panel
7. QA issues panel (with per-item update forms)

This is a lot of scrolling for a decision-making page.

### 7.2 Collapsible Sections for Releases Page

Add `<details>` wrappers around each major section so the admin can collapse panels they've dealt with:

```tsx
// Wrap each `<section className="workspace-panel">` in a collapsible:

<details className="page-section-fold" open>
  <summary className="page-section-summary">
    <span className="panel-kicker">Queue</span>
    <h2>Packages waiting for movement</h2>
    <StatusBadge tone={filteredLiveQueue.length > 0 ? 'watch' : 'ready'}>
      {filteredLiveQueue.length}
    </StatusBadge>
    <span className="section-fold-hint" aria-hidden="true">▴ Collapse</span>
  </summary>
  
  {/* section content */}
</details>
```

```css
.page-section-fold {
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--panel);
  box-shadow: 0 4px 14px rgba(16,32,48,0.04);
}

.page-section-summary {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px;
  cursor: pointer;
  list-style: none;
  border-radius: 16px;
  user-select: none;
}

.page-section-summary::-webkit-details-marker { display: none; }

.page-section-fold[open] .page-section-summary {
  border-bottom: 1px solid var(--line);
  border-radius: 16px 16px 0 0;
}

.page-section-fold > *:not(summary) {
  padding: 14px;
}

.section-fold-hint {
  margin-left: auto;
  color: var(--muted);
  font-size: 0.75rem;
}

.page-section-fold:not([open]) .section-fold-hint::text {
  content: '▾ Expand';
}
```

### 7.3 QA Issues: Inline Status Changes (Already Present — Speed Enhancement)

The QA issues section already has per-issue `<select>` + submit button. To make it faster:

1. Add `onchange` auto-submit (remove the explicit "Update" button for inline status changes):
```tsx
// Convert:
<select name="status" defaultValue={issue.status}>
// To:
<select 
  name="status" 
  defaultValue={issue.status}
  onChange={(e) => {
    const form = e.currentTarget.closest('form');
    form?.requestSubmit(); // auto-submit on change
  }}
>
```

2. Add keyboard shortcut labels to the QA issue actions:
```
A = Acknowledge focused issue
R = Resolve focused issue
I = Ignore focused issue
```

### 7.4 "Batch Approve All Review Queue" — Confirmation Inline

The current "Batch approve review queue" button submits immediately with no confirmation. At scale this is dangerous. Replace with a two-step inline confirm:

```tsx
function BatchApproveButton({ count }: { count: number }) {
  const [confirming, setConfirming] = useState(false);
  
  if (!confirming) {
    return (
      <button 
        type="button"
        className="control-secondary-link"
        onClick={() => setConfirming(true)}
        disabled={count === 0}
      >
        Batch approve {count} review items
      </button>
    );
  }
  
  return (
    <div className="inline-confirm" role="status">
      <span>Approve all {count} review items?</span>
      <button type="submit" className="control-primary-link">Confirm approve</button>
      <button type="button" className="control-ghost-button" onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </div>
  );
}
```

```css
.inline-confirm {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--warning);
  border-radius: 10px;
  background: var(--warning-soft);
  animation: shell-rise 200ms ease both;
}
```

---

## 8. Studio Forms: Progressive Disclosure & Jump Navigation

### 8.1 Current State

The tour studio editor form is a very long single-column form. The step rail (studio-step-rail) exists as a sticky sidebar in a 3-column layout — but it only shows steps sequentially with no completion indicators.

### 8.2 Section Jump Rail (Enhanced)

Transform the step rail into a proper jump navigation with completion state and a keyboard shortcut:

```tsx
// In tour-studio-editor-form.tsx
// The studio-step-rail should become a proper <nav>:

<nav className="studio-step-rail" aria-label="Form section navigation">
  <div className="studio-step-list">
    {sections.map((section, index) => (
      <a 
        key={section.id}
        href={`#section-${section.id}`}
        className="studio-step"
        data-complete={section.isComplete ? 'true' : 'false'}
        aria-current={activeSection === section.id ? 'step' : undefined}
      >
        <span className="studio-step-index" aria-hidden="true">
          {section.isComplete ? '✓' : index + 1}
        </span>
        <div className="studio-step-copy">
          <strong>{section.label}</strong>
          <span>{section.isComplete ? 'Complete' : section.hint}</span>
        </div>
      </a>
    ))}
  </div>
  
  {/* Keyboard hint */}
  <div className="step-rail-hint">
    <kbd>⌘S</kbd> to save
  </div>
</nav>
```

```css
.studio-step[data-complete='true'] .studio-step-index {
  background: var(--positive-soft);
  color: var(--positive);
}

.studio-step[aria-current='step'] {
  background: var(--accent-soft);
  border-radius: 10px;
}

.step-rail-hint {
  margin-top: 16px;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 10px;
  font-size: 0.78rem;
  color: var(--muted);
  text-align: center;
}
```

### 8.3 Collapsible Form Sections

Long studio forms should have collapsible `<details>` sections so admins can jump directly to the section they need:

```tsx
// Each section in the studio form:
<details 
  id={`section-${section.id}`}
  className="studio-section-fold"
  open={section.id === 'core'} // First section open by default
>
  <summary className="studio-section-summary">
    <div>
      <span className="panel-kicker">{section.kicker}</span>
      <h2>{section.title}</h2>
    </div>
    {section.isComplete && (
      <StatusBadge tone="validated">Complete</StatusBadge>
    )}
    {section.missingCount > 0 && (
      <StatusBadge tone="watch">{section.missingCount} missing</StatusBadge>
    )}
  </summary>
  
  <div className="studio-form-grid">
    {/* section fields */}
  </div>
</details>
```

```css
.studio-section-fold {
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--panel);
  overflow: hidden;
}

.studio-section-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
  cursor: pointer;
  list-style: none;
  gap: 10px;
}

.studio-section-fold[open] .studio-section-summary {
  border-bottom: 1px solid var(--line);
  background: rgba(255,255,255,0.94);
}

.studio-section-fold > *:not(summary) {
  padding: 14px;
}
```

### 8.4 Autosave Status Bar (Speed Feedback)

The sticky action bar currently shows static state. Make it speed-informative:

```tsx
<div className="sticky-action-bar">
  <div className="sticky-action-bar-status">
    {state.status === 'idle' && lastSaved && (
      <span className="save-indicator save-indicator--saved">
        ✓ Saved {formatRelativeTime(lastSaved)}
      </span>
    )}
    {state.status === 'idle' && !lastSaved && hasUnsavedChanges && (
      <span className="save-indicator save-indicator--unsaved">
        ● Unsaved changes
      </span>
    )}
    {state.status === 'success' && (
      <span className="save-indicator save-indicator--success">
        ✓ {state.message}
      </span>
    )}
    {state.status === 'error' && (
      <span className="save-indicator save-indicator--error">
        ✗ {state.message}
      </span>
    )}
  </div>

  <div className="sticky-action-bar-hint">
    <kbd>⌘S</kbd>
  </div>

  <div className="sticky-action-bar-actions">
    <button type="submit" className="control-primary-link">
      {isPending ? (
        <span className="spinner" aria-hidden="true" />
      ) : null}
      Save changes
    </button>
  </div>
</div>
```

```css
.save-indicator {
  font-size: 0.82rem;
}
.save-indicator--saved { color: var(--positive); }
.save-indicator--unsaved { color: var(--warning); }
.save-indicator--error { color: var(--danger); }

.spinner {
  display: inline-block;
  width: 12px;
  height: 12px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 600ms linear infinite;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .spinner { animation: none; border-top-color: rgba(255,255,255,0.7); }
}
```

---

## 9. Command Palette: Power-User Redesign

### 9.1 Current State

The command palette opens via `Cmd+K` or `/`. It searches routes and quick-create items. The results are flat links.

### 9.2 Redesigned Command Palette Architecture

The command palette should be the single fastest path to any action in the system:

```
┌─────────────────────────────────────────────────────────────┐
│  🔍  Search tours, pages, actions, shortcuts…          ⌘K  │
├─────────────────────────────────────────────────────────────┤
│  RECENT                                                      │
│  → Istanbul Bosphorus Full-Day…        PUBLISHED  Open →   │
│  → Releases page                                  Open →   │
├─────────────────────────────────────────────────────────────┤
│  QUICK CREATE                                                │
│  + New tour                                        ⌘N      │
│  + New option                                              │
├─────────────────────────────────────────────────────────────┤
│  NAVIGATION                                                  │
│  → Overview                                         G O    │
│  → Tour catalog                                     G T    │
│  → Releases                                         G R    │
├─────────────────────────────────────────────────────────────┤
│  ACTIONS (context-aware)                                    │
│  ⚡ Batch approve review queue     (8 items ready)          │
│  ⚡ Run scheduled releases          (2 due now)             │
└─────────────────────────────────────────────────────────────┘
```

**Key additions:**
1. **Recent items** — last 5 pages/tours visited (from `sessionStorage`)
2. **Context-aware actions** — if there are pending batch approvals, surface them in the palette
3. **Keyboard shortcut display** next to each item
4. **Result metadata** — show status badge inline in palette results for tours
5. **Groups with headers** — visually separated result categories

### 9.3 Enhanced Command Palette Component

```tsx
// /src/components/shell/super-admin-command-menu.tsx (enhanced)

type CommandItem = {
  type: 'navigation' | 'quick-create' | 'action' | 'recent' | 'tour';
  href?: string;
  action?: () => void;
  label: string;
  description?: string;
  shortcut?: string;
  meta?: string;
  badge?: { tone: string; label: string };
};

// Group items by type for display:
const groups = [
  { label: 'Recent', items: recentItems },
  { label: 'Quick Create', items: quickCreateItems },
  { label: 'Navigation', items: navItems },
  { label: 'Actions', items: contextActions }, // batch approve etc.
  { label: 'Tours', items: tourSearchResults }, // only when query is typed
];

// Each result renders:
<a role="option" aria-selected={index === activeIndex} className="command-menu-item">
  <div className="command-item-main">
    <strong>{item.label}</strong>
    {item.description && <span>{item.description}</span>}
  </div>
  <div className="command-item-meta">
    {item.badge && <StatusBadge tone={item.badge.tone}>{item.badge.label}</StatusBadge>}
    {item.shortcut && <kbd>{item.shortcut}</kbd>}
  </div>
</a>
```

### 9.4 Recent Items Tracking

```tsx
// /src/hooks/use-recent-items.ts
'use client';
const MAX_RECENT = 5;
const STORAGE_KEY = 'sealand-recent-items';

export function useRecentItems() {
  const addRecent = (item: { href: string; label: string; type: string }) => {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    const filtered = stored.filter((i: typeof item) => i.href !== item.href);
    const next = [item, ...filtered].slice(0, MAX_RECENT);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };
  
  const getRecent = (): Array<{ href: string; label: string; type: string }> => {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
  };
  
  return { addRecent, getRecent };
}

// Call addRecent() on every page navigation in the shell layout
```

---

## 10. Cross-Page Quick Actions & Context Menus

### 10.1 Status Change Without Opening Studio

Many super-admin operations are just status changes. Add a universal quick-status-change component that works from anywhere:

```tsx
// /src/components/workspace/quick-status-change.tsx
// A standalone dropdown button that submits a status-change server action
// Can be embedded in: tour rows, stack-rows on dashboard, inspector, release lanes

export function QuickStatusChange({ tourId, currentStatus, allowedTransitions }) {
  return (
    <details className="row-action-menu">
      <summary 
        className="control-ghost-button"
        aria-label={`Change status from ${currentStatus}`}
      >
        {currentStatus} ▾
      </summary>
      <div className="row-action-popover" role="menu">
        {allowedTransitions.map(status => (
          <form key={status} action={updateTourStatusAction}>
            <input type="hidden" name="tourId" value={tourId} />
            <input type="hidden" name="status" value={status} />
            <button 
              type="submit" 
              className="row-action-item"
              role="menuitem"
            >
              → {status}
            </button>
          </form>
        ))}
      </div>
    </details>
  );
}
```

### 10.2 "Open in New Tab" for Studio Links

Add a secondary `Cmd+Click` hint to all studio-opening links. No code change needed — native browser behavior — but add a `title` attribute for discoverability:

```tsx
<Link 
  href={`/catalog/tours/${tour.id}`} 
  className="control-primary-link"
  title="Open tour studio (Cmd+Click to open in new tab)"
>
  Open studio
</Link>
```

### 10.3 Cross-Page Breadcrumb Navigation

Every page deeper than 1 level should show a linked breadcrumb. Currently, the `eyebrow` span provides context but isn't interactive:

```tsx
// Replace:
<span className="eyebrow">Catalog · Tours</span>

// With:
<nav aria-label="Breadcrumb" className="breadcrumb">
  <ol>
    <li><Link href="/overview">Overview</Link></li>
    <li aria-hidden="true">/</li>
    <li><Link href="/catalog/tours">Catalog</Link></li>
    <li aria-hidden="true">/</li>
    <li aria-current="page">Istanbul Bosphorus Full-Day…</li>
  </ol>
</nav>
```

```css
.breadcrumb ol {
  display: flex;
  align-items: center;
  gap: 6px;
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 0.76rem;
  color: var(--muted);
}

.breadcrumb a {
  color: var(--accent);
  font-weight: 600;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.breadcrumb [aria-current='page'] {
  color: var(--ink);
  font-weight: 700;
}
```

---

## 11. Speed-Optimised CSS Patterns

### 11.1 Focus-Within Row Interactions

```css
/* Tour rows reveal actions on hover AND keyboard focus-within */
.tour-row:hover,
.tour-row:focus-within {
  border-color: rgba(179, 104, 65, 0.2);
}

/* Make rows themselves focusable for keyboard nav */
.tour-row[tabindex] {
  cursor: pointer;
}

.tour-row[tabindex]:focus {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
```

### 11.2 Loading State for All Server Action Buttons

Any button that triggers a server action should show a loading state. Add a utility class:

```css
/* Applied via JS when form submit is pending */
button[aria-busy='true'] {
  cursor: wait;
  opacity: 0.72;
  pointer-events: none;
}

button[aria-busy='true']::after {
  content: ' …';
}
```

### 11.3 Tooltip for Shortcut Hints

```css
/* Simple CSS-only tooltips for shortcut hints on buttons */
[data-shortcut]::after {
  content: attr(data-shortcut);
  position: absolute;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(16,32,48,0.88);
  color: #fff;
  font-size: 0.72rem;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 180ms ease;
}

[data-shortcut]:hover::after,
[data-shortcut]:focus::after {
  opacity: 1;
}
```

Usage:
```tsx
<button 
  type="submit" 
  className="control-primary-link"
  data-shortcut="⌘S"
  style={{ position: 'relative' }}
>
  Save changes
</button>
```

### 11.4 Sticky Section Headers in Long Lists

For the releases page and audit log with many items, add sticky section sub-headers:

```css
.stack-section-header {
  position: sticky;
  top: calc(var(--toolbar-height, 82px) + 8px);
  z-index: 5;
  padding: 6px 14px;
  background: rgba(239, 235, 226, 0.96);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid var(--line);
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
```

---

## 12. Implementation Roadmap (Speed Layer)

### Sprint 1 — Quick Wins (1–2 days each)

| # | Enhancement | File(s) | Effort |
|---|-------------|---------|--------|
| 1 | Add `⌘K` label to command menu button in toolbar | `super-admin-shell.tsx` | 0.25d |
| 2 | Add `?` shortcut overlay button | `super-admin-shell.tsx` + new component | 0.5d |
| 3 | Add `data-shortcut` tooltip CSS + apply to Save button | `globals.css` + studio forms | 0.5d |
| 4 | Add G+letter navigation shortcuts via `useGlobalKeyboard` | new hook + shell | 0.5d |
| 5 | Hover-reveal row actions (CSS only) | `globals.css` | 0.25d |
| 6 | Make KPI metric tiles clickable links | `page.tsx` (overview) | 0.25d |
| 7 | QA issues: auto-submit on select change (remove "Update" button) | `releases/page.tsx` | 0.25d |
| 8 | Inline confirm for Batch Approve button | `releases/page.tsx` | 0.5d |
| 9 | Collapsible inspector detail sections | `catalog/tours/page.tsx` | 0.5d |
| 10 | Add `⌘S` save shortcut in global keyboard hook | hook (from #4) | 0.25d |

### Sprint 2 — Medium Effort (2–4 days each)

| # | Enhancement | File(s) | Effort |
|---|-------------|---------|--------|
| 11 | Collapsible sidebar nav groups with localStorage persistence | `super-admin-nav.tsx` | 1d |
| 12 | Notification drawer (slide-in panel) | new component + shell | 1.5d |
| 13 | Enhanced command palette (groups, recent items, metadata) | `super-admin-command-menu.tsx` | 2d |
| 14 | Row keyboard navigation in catalog (↑↓ + Space) | new client component | 1d |
| 15 | Collapsible form sections in studio | studio form components | 1.5d |
| 16 | Collapsible page sections on releases page | `releases/page.tsx` | 0.5d |
| 17 | Breadcrumb navigation on all pages | reusable component | 1d |
| 18 | Inspector panel: actions-first redesign + quick status change | `catalog/tours/page.tsx` | 1d |
| 19 | Autosave with spinner + relative timestamp | studio forms | 1.5d |

### Sprint 3 — High Value, Larger Effort

| # | Enhancement | File(s) | Effort |
|---|-------------|---------|--------|
| 20 | Dashboard action-queue mode (`?mode=action`) | `page.tsx` (overview) | 2d |
| 21 | Live search with `useTransition` (no page reload) | `catalog/tours/page.tsx` | 1d |
| 22 | Inline actions on dashboard stack-rows | `page.tsx` + actions | 2d |
| 23 | Full shortcut reference overlay (`?` key) | new component | 1d |
| 24 | Recent items in command palette (sessionStorage) | `super-admin-command-menu.tsx` | 1d |
| 25 | Context-aware actions in command palette (batch approve count) | `super-admin-command-menu.tsx` | 1.5d |

---

## Appendix A — Shortcut Discoverability UX

One of the biggest speed barriers is not knowing shortcuts exist. Three patterns fix this:

1. **Visible shortcut hints on buttons** — `data-shortcut="⌘S"` tooltip on Save, `⌘K` label on Command menu button
2. **`?` overlay** — opens a readable shortcut reference modal. Should be shown once on first login with a "Got it" dismissal
3. **Inline hints in empty states** — when the catalog is empty, show "Press `N` to create your first tour"
4. **Sidebar jump bar** — the `[Jump to…  ⌘K]` component at the bottom of the sidebar is a permanent visible reminder

---

## Appendix B — Accessibility Note for Speed Features

All speed features must remain keyboard-accessible. Key rules:
- All `<details>/<summary>` toggles (nav groups, inspector sections, form sections) must support `Enter` and `Space` to toggle — this is native browser behavior, no extra work needed
- All popover action menus must trap focus when open (Tab cycles through items, Esc closes)
- Arrow-key navigation in catalog rows must not break if JavaScript is unavailable (rows remain clickable links)
- Keyboard shortcuts must not conflict with browser defaults (`Cmd+S` for save is safe; avoid `Cmd+W`, `Cmd+T`, `F5`, etc.)
- All shortcut hints displayed as `<kbd>` elements are read by screen readers correctly

---

*Audit produced by Claude (Anthropic) — April 2026. No files were modified during this review.*

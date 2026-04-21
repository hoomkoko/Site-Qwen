# Super-Admin Design System

## Purpose

This document defines the **design system for the SeaLand super-admin**.

It is based on the current codebase foundation and the latest locked super-admin architecture for:
- product-first catalog management
- option-driven operational setup
- a calm, premium control-plane visual language
- consistent admin UX across dashboard, product studio, options, media, settings, and operations

This is the **source of truth** for the super-admin UI layer.

---

# 1. Design principles

## 1.1 Calm control plane
The super-admin should feel:
- stable
- operational
- premium
- readable
- restrained

It should **not** feel like:
- a flashy dashboard product
- a crowded marketplace backend
- a legacy CMS
- a prototype stitched from unrelated admin screens

## 1.2 One system, not many
All super-admin areas must share:
- one shell
- one spacing rhythm
- one card language
- one table language
- one form language
- one status system
- one modal/drawer pattern

## 1.3 Product vs option clarity
The visual system must support the information architecture:

- **Product** = marketing/catalog shell
- **Option** = operational source of truth

So the UI must make this distinction obvious:
- product pages feel editorial and structured
- option pages feel operational and decision-oriented

## 1.4 Quiet hierarchy
The interface should rely on:
- spacing
- typography
- grouping
- controlled contrast

It should **not** rely on:
- loud borders everywhere
- too many badge colors
- excessive shadows
- over-carded layouts

## 1.5 Scannability first
Every primary admin surface should be understandable in one scan:
- what this page is
- what can be edited here
- what is summary vs detail
- what is primary action
- what is blocking or warning

---

# 2. Visual foundation

## 2.1 Core color tokens

These are the core design tokens already present in the codebase and should remain the base palette.

### App and surfaces
- `--app-bg: #e9e6dd`
- `--surface-sidebar: #142331`
- `--surface-content: rgba(255, 255, 255, 0.82)`
- `--surface-editor: rgba(255, 255, 255, 0.92)`
- `--surface-raised: #ffffff`
- `--surface-modal: #fffcf8`
- `--surface-sticky-rail: rgba(245, 242, 236, 0.94)`

### Text
- `--text-primary: #102030`
- `--text-secondary: #34485c`
- `--text-muted: #55687a`
- `--text-subtle: #738392`
- `--text-inverse: rgba(255, 250, 244, 0.92)`

### Accent
- `--accent: #a45d38`
- `--accent-strong: #8d4e2e`
- `--accent-soft: rgba(164, 93, 56, 0.12)`

### Status
- `--success: #1e7a57`
- `--success-soft: rgba(30, 122, 87, 0.14)`
- `--warning: #926712`
- `--warning-soft: rgba(146, 103, 18, 0.14)`
- `--danger: #a13f33`
- `--danger-soft: rgba(161, 63, 51, 0.14)`
- `--info: #2e5b8a`
- `--info-soft: rgba(46, 91, 138, 0.14)`

## 2.2 Border tokens
- `--color-border-subtle`
- `--color-border-default`
- `--color-border-strong`
- `--color-border-inverse`

### Rule
Use borders as separators, not decoration.

## 2.3 Shadows
- `--shadow-sm`
- `--shadow-md`
- `--shadow-lg`
- `--shadow-xl`

### Rule
Use shadows sparingly:
- sidebar / floating surfaces: acceptable
- modal / drawer: acceptable
- cards: light only
- every section card on a page: not acceptable

---

# 3. Spacing and density

## 3.1 Spacing scale
Use the current spacing scale consistently:
- 4
- 8
- 12
- 16
- 20
- 24
- 32
- 40
- 48
- 64

Mapped tokens:
- `--space-1`
- `--space-2`
- `--space-3`
- `--space-4`
- `--space-5`
- `--space-6`
- `--space-8`
- `--space-10`
- `--space-12`
- `--space-16`

## 3.2 Layout rhythm
Use:
- **16px** for compact internal spacing
- **24px** for most section internals
- **32px** for section separation inside editor panels
- **40–48px** for page-level rhythm

## 3.3 Row density
Use the defined density tokens:
- compact = `42px`
- default = `48px`
- comfortable = `56px`

### Recommended usage
- tables with many records: compact/default
- form rows: default
- summary cards and KPIs: comfortable

---

# 4. Radius system

Use the existing radius scale:
- xs = 6px
- sm = 8px
- md = 12px
- lg = 16px
- xl = 20px
- pill = 999px

## Rule
- form inputs: small to medium
- cards: medium
- modals/drawers: large
- status badges and chips: pill

Do not mix many radius styles on the same page.

---

# 5. Typography system

## 5.1 Token scale
Use the current typography tokens:

- `--text-page-title`
- `--text-section-title`
- `--text-panel-title`
- `--text-metric`
- `--text-label`
- `--text-body`
- `--text-helper`
- `--text-meta`
- `--text-table`

## 5.2 Hierarchy

### Page title
Use for route-level page titles only.

### Section title
Use for major editor sections and studio panels.

### Panel title
Use for cards, side rails, and grouped modules.

### Label / meta / helper
Use for:
- field labels
- small metadata
- supporting explanations
- status context
- instructional copy

## 5.3 Tone
The copy should sound:
- direct
- professional
- operational
- calm

Avoid:
- marketing hype in admin UI
- verbose help text
- overly playful labels

---

# 6. Shell system

## 6.1 App shell
The super-admin uses a two-column app shell:
- fixed/expandable sidebar
- main content area

### Existing layout tokens
- `--sidebar-width: 264px`
- `--sidebar-collapsed: 64px`
- `--toolbar-height: 72px`
- `--content-max: 1440px`

## 6.2 Sidebar
Sidebar should remain:
- dark
- structured
- stable
- utility-first

### Sidebar must contain
- brand
- nav groups
- support / profile / utility actions

### Sidebar should not contain
- page-specific editors
- route-specific action clutter
- oversized badges on every item

## 6.3 Top toolbar
Toolbar is for:
- page context
- search/command
- environment/status
- notifications
- account / theme / quick actions

Do not turn the toolbar into a second navigation layer.

---

# 7. Surface model

## 7.1 Primary surface types

The super-admin should use only a small set of standard surfaces:

### A. Page
For route-level screens.

### B. Section
For grouped functional content inside a page.

### C. Card
For compact summary or controlled grouped content.

### D. Rail
For sticky summary / derived state / contextual actions.

### E. Modal
For focused decision tasks.

### F. Drawer
For secondary workflows and inline editing.

### G. Table/List
For operational collections.

## 7.2 Surface rules
Use one dominant surface per page.
Avoid stacking too many card-within-card-within-card layers.

### Good
- page
- one main section flow
- one side rail
- one optional inset card group

### Bad
- page
- outer card
- inner card
- nested card
- highlighted panel
- extra rail card
- modal-like inset inside section

---

# 8. Core UI primitives

These primitives already exist and should become the standard baseline.

## 8.1 Buttons
Supported variants:
- primary
- secondary
- ghost
- danger
- link

Supported sizes:
- sm
- md
- lg

### Rules
- one primary action per local region
- avoid multiple primary buttons in the same card
- use ghost for minor utility actions
- use danger only for destructive flows

## 8.2 Cards
Use cards for:
- grouped summary
- metrics
- read-only support info
- contained operational modules

Do not wrap every editor section in a heavy card if the page already provides enough structure.

## 8.3 Fields
Standard field primitives:
- input
- textarea
- select
- checkbox
- radio
- switch

### Field rules
- one layout language for labels, hints, errors
- no inline custom field styling unless absolutely necessary
- use structured controls before free text whenever possible

## 8.4 Badges
Badges are for:
- status
- type
- readiness
- tone-limited metadata

### Do not use badges for
- every small detail
- decorative visual noise
- replacing proper headings or metadata rows

## 8.5 Tabs / segmented controls
Use tabs only for:
- clearly separate content groups
- stable information architecture
- not as a patch for poor page structure

## 8.6 Dialog and drawer
Use:
- modal for confirmation and focused editing
- drawer for contextual secondary edits

Do not use modal for large editor workflows that need scanning.

---

# 9. Status system

## 9.1 StatusBadge
Use the existing tone system consistently.

Supported semantic tones should map to:
- ready / validated / published → success
- draft / review / watch → warning
- blocked / qa-blocked → danger
- audit / role / informational → neutral/info

## 9.2 Status rules
Use status only for meaningful operational states:
- draft
- active
- blocked
- review
- published
- archived
- ready

Do not invent many one-off tone names.

---

# 10. Page archetypes

## 10.1 Dashboard page
Purpose:
- overview
- KPIs
- alerts
- recent activity
- shortcuts

Should feel:
- concise
- readable
- not like a BI platform

## 10.2 Collection page
Examples:
- products
- options
- bookings
- reviews
- users
- media

Structure:
- page header
- filters/search
- table or card list
- bulk actions only if needed
- detail access

## 10.3 Studio/editor page
Examples:
- product editor
- option editor
- homepage modules

Structure:
- page header
- section nav
- main form/content column
- summary or readiness rail

## 10.4 Settings page
Should feel quieter and more compact than product studios.
Less merchandising, more utility.

---

# 11. Product editor design system

## 11.1 Product editor role
The product editor is a **catalog/marketing shell**.

It should not visually behave like an operational inventory form.

## 11.2 Product section order
1. Basics
2. Summary & Trust
3. Media
4. Highlights
5. Description
6. Includes / Excludes
7. Itinerary
8. Important Information
9. Merchandising & SEO
10. Options Overview

## 11.3 Product page visual tone
The product editor should feel:
- editorial
- calm
- descriptive
- catalog-oriented

## 11.4 Product read-only rail
Show:
- from price
- active option count
- aggregated languages
- aggregated logistics posture
- aggregated cancellation posture
- default option if present

This rail must be compact and clearly read-only.

---

# 12. Option editor design system

## 12.1 Option editor role
The option editor is the **operational source of truth**.

It should feel:
- structured
- precise
- operational
- schedule/price/logistics-first

## 12.2 Option section order
1. Identity
2. Pricing Basis & Traveler Types
3. Scheduling & Date Plans
4. Time Slots
5. Pricing Tiers & Date-Based Pricing
6. Languages
7. Meeting / Pickup
8. Booking Questions
9. Add-ons
10. Policy

## 12.3 Option page visual tone
The option editor should use:
- stronger section grouping
- clearer operational summaries
- more status and rule visibility
- tighter scan patterns

## 12.4 Avoid
- catch-all “commercial notes” sections
- “publish” sections as dumping grounds
- mixing time slots into language settings
- mixing booking questions into unrelated tabs

---

# 13. Options overview cards

## 13.1 Required card structure

### Top row
- option title
- variant label
- status
- default
- popular

### Middle row
- main/from price
- pricing basis
- schedule summary
- time-slot count
- cancellation summary

### Support row
- language summary
- pickup or meeting cue
- availability note

### Footer actions
- edit
- duplicate
- set default
- archive

## 13.2 Compare modal
Compare is support-only.
The normal card/list scan should already be strong enough.

---

# 14. Forms and field behavior

## 14.1 Use structured inputs first
Prefer:
- select
- checkbox
- radio
- switch
- segmented control

before:
- long free-text boxes

## 14.2 Conditional fields
Conditional logic should:
- reduce clutter
- reveal only when needed
- never surprise the user by hiding required logic too late

## 14.3 Required fields
Required fields should be obvious at scan level.
Avoid subtle required states.

## 14.4 Help text
Use short, directive hints.
Do not write paragraph-style field descriptions unless absolutely necessary.

---

# 15. Tables and list behavior

## 15.1 Collection views
Tables should use one consistent language for:
- row height
- status placement
- action menus
- filter bars
- bulk actions
- empty states

## 15.2 Empty states
Use a standard empty-state pattern with:
- title
- one-line explanation
- primary action
- optional helper action

No dead blank panels.

---

# 16. Filters, search, and bulk actions

## 16.1 Filters
Filters must be:
- compact
- local to the page
- not visually heavier than the content they filter

## 16.2 Search
Search belongs in the collection header/filter bar or global command surface.
Do not duplicate search controls unnecessarily.

## 16.3 Bulk actions
Bulk actions should appear only when selection exists.
Do not keep permanent bulk-action chrome on pages where it is rarely used.

---

# 17. Drawers, modals, and side rails

## 17.1 Right rails
Use rails for:
- summary
- readiness
- derived information
- related actions

Do not put the main editable workflow into a narrow rail.

## 17.2 Modals
Use for:
- confirmation
- compare
- quick edits
- destructive action confirmation

## 17.3 Drawers
Use for:
- secondary editing
- lookups
- scoped contextual flows

---

# 18. Accessibility rules

## 18.1 Minimum expectations
All super-admin surfaces must maintain:
- visible focus
- keyboard navigation
- semantic headings
- explicit button labels
- accessible status labels
- readable contrast

## 18.2 Do not rely only on color
Status and validation must not be color-only.

## 18.3 Dense tables
Even dense pages must preserve keyboard and screen-reader usability.

---

# 19. Interaction design rules

## 19.1 Progressive disclosure
Show the minimum required structure first.
Reveal complexity only where needed.

## 19.2 Save behavior
Save patterns must feel consistent:
- draft/save
- publish
- duplicate
- archive

## 19.3 Feedback
Every significant action should produce clear feedback:
- success
- warning
- blocked/error
- pending

---

# 20. What to stop doing

## Stop
- adding more rules to one giant global stylesheet
- creating new generic classes like `workspace-panel`
- mixing inline design decisions into feature components
- duplicating old and new admin surfaces
- using “publish” as a catch-all advanced section
- letting product and option edit the same operational facts
- stacking too many heavy cards in one page
- treating compare modal as the main way to understand options

## Keep
- shell primitives
- token-based styling
- standard UI primitives
- clear product vs option distinction
- low-noise status system
- consistent density and spacing

---

# 21. Recommended implementation sequence

1. freeze new legacy global styling
2. enforce token usage
3. clean product editor IA
4. clean option editor IA
5. standardize option cards
6. standardize tables/list rows
7. standardize summary rails
8. standardize settings modules
9. remove duplicate visual systems

---

# 22. Final design intent

The SeaLand super-admin should feel like:

- a premium travel operations control plane
- calm instead of noisy
- structured instead of improvised
- operational without looking industrial
- modern without looking trendy
- consistent across all surfaces

It should not feel like multiple admin products merged together.

This document is the baseline design language for all future super-admin implementation work.

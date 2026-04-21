# SeaLand Super-Admin — Section-by-Section Codex Prompt for Remaining Partials & Missing Work

Use this prompt in Codex as a guided implementation spec.

---

## Prompt for Codex

You are a senior staff-level full-stack engineer working inside the SeaLand codebase.

Your task is to implement the **remaining partial and missing parts** of the super-admin based on the latest locked architecture for:

- parent **Product**
- child **Options**
- option-owned operational logic
- minimal product shell creation
- reusable admin dependencies

This is **not** a redesign from scratch.
This is a **targeted implementation pass** to finish the parts that are still partial or missing.

You must preserve current working behavior where possible, but align the super-admin with this rule:

> **Product = marketing/catalog shell**  
> **Option = operational source of truth**

Do not reintroduce operational ownership back into the parent product editor.

---

# Global implementation rules

## Source of truth
Implement these ownership rules strictly:

### Product owns only
- title
- slug
- category
- destination/location
- manual marketing duration
- hero/gallery/video
- subtitle / short description
- highlights
- description
- includes / excludes
- itinerary
- important info
- SEO / merchandising
- reserve-now-pay-later at product level
- derived read-only summaries from options:
  - from price
  - aggregated languages
  - aggregated logistics
  - aggregated cancellation posture

### Option owns all operational data
- pricing basis
- traveler pricing
- pricing tiers
- season/date plans
- time slots
- blackout rules
- capacity/cutoff
- languages
- meeting / pickup
- booking questions
- add-ons
- policy
- option summary bullets / availability notes / sellability summary

## UI/UX rules
- remove mixed ownership confusion
- do not leave the same editable fact on both product and option
- keep product editor calmer and more marketing-oriented
- keep option editor operational and decision-oriented
- remove dumping-ground sections
- no new giant global CSS additions
- prefer existing admin shell and component primitives if still valid
- avoid introducing new generic legacy class names

## Delivery rules
Work section by section.
After each section:
- update types/schemas
- update editor UI
- update save/load logic
- update validation
- remove old dead fields from that surface
- keep repository compiling

Create a final report file at repo root named:

`SUPER_ADMIN_PRODUCTS_OPTIONS_IMPLEMENTATION_REPORT.md`

The report must contain:
- completed sections
- files changed
- fields removed from product
- fields added/moved to option
- migration handling done
- validation/build status
- follow-up items not done

---

# Section 1 — Parent Product Editor Cleanup

## Goal
Turn the parent product editor into a true marketing/catalog shell.

## Implement
Restructure the parent product editor to only contain these sections:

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

## Remove from editable product UI
Delete or hide from the product editor:
- product-level pricing fields
- product-level pricing type
- product-level booking questions
- product-level add-ons
- product-level meeting info / pickup details
- product-level operational languages
- product-level operational cancellation settings
- product-level schedule / availability controls

## Replace with read-only derived summary
Add a compact read-only summary rail/card on product pages showing:
- lowest active option price
- active option count
- aggregated languages from options
- aggregated logistics posture from options
- aggregated cancellation posture from options
- default option if one exists

## Required outcome
The product editor should feel clearly non-operational.

---

# Section 2 — Replace New Product Flow

## Goal
Replace the current heavy new-product wizard with a minimal shell-first flow.

## New required creation flow
Step 1:
Create parent product shell with only:
- title
- category
- destination/location
- slug
- optional manual marketing duration
- status = draft

Step 2:
Immediately redirect to forced first option creation.

## Rules
- a product may exist in draft only very briefly without a full setup
- first option creation must start immediately after shell creation
- itinerary can be added later
- media can be added later
- do not ask for meeting point during shell creation
- do not ask for image during shell creation

## Product publish rule for now
Do not over-engineer publish blockers in this pass.
Only keep the minimal logic already agreed later if needed.
This section is mainly about restructuring creation flow.

## Required outcome
The new-product flow becomes:
`Create shell -> Create first option -> Return to product editor`

---

# Section 3 — Product Section Ordering and Labels

## Goal
Fix categorization and section naming in the product editor.

## Implement exact product section order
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

## Notes
- merge or rename old hybrid sections to fit this order
- remove category confusion such as pricing/availability on product
- keep section names plain and operator-friendly
- if canonical/internal section IDs differ, map them cleanly, but user-facing labels must match the new model

## Required outcome
No old hybrid product IA remains visible.

---

# Section 4 — Option Editor Restructure

## Goal
Make the option editor the single operational source of truth.

## Implement exact option editor order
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

## Remove old catch-all sections
Remove or split old sections like:
- Commercial notes
- Publish as advanced dumping ground
- availability/languages mixed buckets

## Required outcome
The option editor reads like an operator workflow, not a mixed legacy form.

---

# Section 5 — Option Identity

## Goal
Make option identity simple and scannable.

## Implement fields
- title (single title only)
- variant label
- status
- default flag
- popular flag
- option type/category if still useful internally
- sort order

## Notes
- do not introduce public title + internal title split in v1
- one title is enough
- keep option cards/listings consistent with this simplified identity

## Required outcome
Options are easy to distinguish in overview lists and edit screens.

---

# Section 6 — Pricing Basis & Traveler Types

## Goal
Finish structured pricing ownership on options.

## Required pricing basis support
Support all of these on options:
- per_person
- per_group
- per_vehicle
- per_boat
- per_table
- per_package
- per_hour

## Rules
- one option must use one pricing basis only
- mixed pricing basis requires separate options

## Traveler categories
Support:
- adult
- child
- infant
- senior
- youth

## Age ranges
Do not define age ranges inside options.
Age ranges must come from a reusable global source outside product/option editing.

## Rules
- infants can be free
- adult-only options are not needed
- child-must-be-with-adult rule is supported
- no minimum-age operational restriction in this pass
- no child-not-allowed-by-slot rule in this pass

## Required outcome
Pricing basis and traveler categories are cleanly structured and no longer mixed with product-level pricing.

---

# Section 7 — Scheduling & Date Plans

## Goal
Implement scheduling as a first-class option-owned model.

## Required model
Scheduling is fully manual and date-based.

Each option must support:
- reusable season/date plans
- monthly/yearly/date-block based setup
- date-driven availability
- no slot-level seasonal enable/disable logic in this pass if not needed operationally
- no weekend/holiday special mode as separate logic for now

## Implement reusable Season Plans
Season Plans must be first-class reusable objects in v1.

A season/date plan should support:
- name
- date range
- manual applicability
- reusable assignment to options

## Behavior
- availability must be based on date
- if no date plan matches, option should be unavailable
- multiple season plans can exist for one option

## Required outcome
Options stop relying on weak generic availability fields and instead use structured date-plan logic.

---

# Section 8 — Time Slots

## Goal
Separate time slots cleanly from languages and other mixed sections.

## Implement
Time slots must live in their own section.

Each option-level time slot should support:
- start time
- duration
- boarding lead time
- check-in cutoff
- per-option applicability

## Rules
- slot templates are reusable
- storage/assignment stays option-level
- duration may vary inside the same option across slots
- do not force different durations into different options if they are just slot differences

## Blackouts
Blackouts apply at option level, not per slot in this pass.

## Required outcome
Time slots are no longer nested under unrelated sections and the schedule logic becomes understandable.

---

# Section 9 — Pricing Tiers & Date-Based Pricing

## Goal
Implement the remaining structured pricing logic inside options.

## Required support
Support all of these concepts inside option pricing:
- adult/child/infant/senior/youth prices
- quantity / party-size tiers
- seasonal/date-block pricing
- original price / discount presentation if still supported
- selected-category-only tier adjustments

## Rules
- party-size discounts are needed
- tiers may apply to selected traveler categories only
- no minimum departure threshold logic
- no slot-level price override in v1
- no holiday special pricing mode in v1
- when no pricing date block matches, availability should follow date-plan logic and not fallback loosely

## Implementation guidance
Use the best current market approach, but keep it operator-friendly.
Do not create an overcomplicated revenue-management engine.

## Required outcome
Pricing logic becomes structured, option-owned, and date-aware.

---

# Section 10 — Languages

## Goal
Replace weak language setup with structured delivery-mode selection.

## Required model
Languages are informational only.

Each option must allow admin to choose languages with checkboxes for:
- in-person
- audio
- written

## Rules
- language does not vary by time slot in v1
- no greeting language field
- language summary should be auto-generated
- remove weak freeform/manual summary dependence where possible

## Required outcome
Language setup becomes structured and storefront-ready.

---

# Section 11 — Meeting / Pickup

## Goal
Make logistics fully option-owned and structured.

## Required ownership
All meeting/pickup logic must live on options only.

## Pickup rules
Pickup uses:
- fixed global pickup zones
- structured zone selection only
- one option can support multiple zones
- pickup zones are always selected from the global module
- different zones can have different pickup fees
- pickup timing is communicated after booking
- zones do not need priority/seasonality flags in this pass

## Meeting rules
Meeting points stay option-inline in v1.

Support:
- editable text box with Google Maps autocomplete
- optional reuse of same entered records if existing UX supports it simply
- no lat/lng fields in v1
- no seasonal or slot-specific notes
- informational only if multiple meeting points exist

## Mutual exclusivity
An option uses one logistics mode only in v1:
- meeting point
- pickup
Do not support both at once in this pass.

## Checkout-linked logistics behavior
When pickup is enabled, the option must drive required checkout fields for:
- pickup zone
- hotel name
- additional location details if configured

## Required outcome
No parent-level logistics editing remains as source of truth.

---

# Section 12 — Booking Questions

## Goal
Move all booking questions fully into options and clean the model.

## Required model
Booking questions are option-only.

Questions are:
- per booking only
- shown only when required
- text/select only in v1
- can support conditional visibility
- must not duplicate system-generated pickup questions when pickup is enabled

## Best-practice field types for v1
Implement only the useful core types:
- short text
- long text
- select
- yes/no
- number

Skip overbuilt validation logic in this pass.

## Rules
- no file upload
- no traveler-level questions in v1
- system logic should prevent duplicate logistics-related questions
- question visibility can depend on selected logistics mode where needed

## Required outcome
Booking questions become a clean operational section, not scattered under other tabs.

---

# Section 13 — Add-ons

## Goal
Make add-ons fully option-owned and separate from merchandising notes.

## Required model
Add-ons are option-only.

Support:
- per person
- per booking
- quantity-based

Rules:
- add-ons are not mandatory
- no dependency on slot
- no dependency on traveler category
- no seasonal pricing in v1
- no global reusable add-on library in v1
- do not auto-copy add-ons when duplicating option unless the current duplication spec requires copying everything
- but if duplication is set to copy everything, ensure that behavior is explicit and consistent

## UI rule
Do not keep add-ons inside commercial notes.
They must have their own section.

## Required outcome
Add-ons stop polluting merchandising fields and become manageable.

---

# Section 14 — Policy

## Goal
Implement the final agreed policy shape for options.

## Required rules
- no reusable policy library in v1
- structured rules first
- no product-level cancellation ownership
- free cancellation until X hours is the main cancellation model
- weather policy = free text only
- accessibility policy = free text only
- late-arrival policy = structured choices
- no ID/passport requirement field in v1

## Notes
If existing code already has more complex refund tiers, simplify the UI to the agreed v1 posture unless clearly required elsewhere.

## Required outcome
Policy becomes predictable and option-owned.

---

# Section 15 — Options Overview UX

## Goal
Fix options overview so it matches the new ownership and scanning needs.

## Implement option cards/list rows that show
Top:
- option title
- variant label
- status
- default
- popular

Middle:
- from price / main price
- pricing basis
- schedule summary
- time-slot count
- cancellation summary

Support row:
- language summary
- pickup or meeting cue
- availability note

Actions:
- edit
- duplicate
- set default
- archive if current model supports it

## Compare modal
Keep compare only as a support tool.
Do not rely on compare to compensate for poor default option cards.

## Required outcome
Admins should understand options without opening compare first.

---

# Section 16 — Global Modules to Land Now

## Goal
Implement the agreed reusable dependencies needed by the new model.

## Must exist as dedicated modules in v1
- Pickup Zones
- Age Ranges
- Season Plans
- Season Presets

## Simplicity rules
To keep the panel simpler:
- Pickup Zones = dedicated module
- Age Ranges = dedicated module
- Season Plans / Presets = dedicated module
- Meeting points stay option-inline
- No question template library
- No policy preset library
- No slot template library as a global module unless current implementation already makes it easy
- Season Presets are explicitly needed

## Required outcome
The option editor stops carrying too many inline stand-in fields for reusable business logic.

---

# Section 17 — Minimal Publish / Save Behavior

## Goal
Keep publish logic minimal for now without blocking the restructure.

## Implement
Do not overbuild release workflows.

Respect these agreed rules:
- product should not require heavy blockers for now
- hero image alone is not enough reason to block in an aggressive workflow
- option-level save/publish logic should follow the best practical approach

## Specific rule
If identical conflicting defaults exist, block save.

Also:
- there may be no default option while in draft
- do not enforce overbearing readiness systems in this pass

## Required outcome
The restructuring lands without being blocked by a giant QA subsystem.

---

# Section 18 — Duplication / Reuse / Migration

## Goal
Support the agreed duplication behavior and remove old ownership safely.

## Duplication
Support duplication for:
- product
- option
- season plan
- slot templates if applicable in current model

Rules:
- option duplication copies everything
- product duplication does not duplicate all options automatically
- do not add date-shift cloning logic now

## Migration from old product-level data
Current code may still hold old product-level:
- price
- pricing type
- booking questions
- add-ons
- meeting info

Implement safe migration handling:
- remove these from editable product UI
- migrate old data into options
- apply migration across products, including products without options if necessary by creating or assigning into the first option flow
- because data is still not finalized, do not over-invest in migration reporting

## Required outcome
Old product-level operational ownership is retired without leaving editors broken.

---

# Section 19 — Wizard / Editor Replacement Completion

## Goal
Ensure the first refactor also replaces the old new-product wizard and old mixed editor assumptions.

## Required outcome
When finished:
- old heavy new-product wizard is gone or no longer primary
- product editor is marketing/catalog only
- option editor is operational only
- pickup zones module exists
- season plans/presets exist
- age ranges exist
- compare remains supplemental
- no old mixed categorization remains visible

---

# Validation requirements

After implementation:
- run typecheck
- run lint if available
- run build if available
- fix broken imports/exports
- remove dead product-level form code that is no longer used
- remove dead option-section placeholders that were replaced
- keep the repo clean and passing

Do not leave:
- commented-out old fields
- hidden but still mounted duplicate forms
- stale save adapters still writing removed product fields if not needed
- obsolete nav links to removed sections

---

# Final instruction

Implement this section by section in the order given above.
Do not jump to visual polish first.
Do not reintroduce operational ownership into the product editor.
Make the super-admin consistent with the final locked SeaLand products/options model.

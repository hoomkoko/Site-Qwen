# SeaLand Super-Admin Final Refactor Spec
## Products + Options Panel

---

## 1. Objective

This document locks the super-admin architecture for **Products** and **Options** so SeaLand can manage tours with OTA-level operational flexibility for:

- pricing
- manual scheduling
- reusable season plans
- option-driven logistics
- option-driven booking rules

This phase is intentionally focused on the **super-admin only**.

It does **not** include reseller/distributor/B2B configuration in the core authoring flow.

---

## 2. Core architecture decision

### Product = marketing / catalog shell
A **Product** is the shared public-facing shell.

It owns:
- catalog identity
- shared content
- media
- itinerary
- highlights
- SEO / merchandising
- parent-level trust labels that truly apply across the whole product

### Option = sellable operational unit
An **Option** is the real bookable unit and is the source of truth for:
- pricing
- pricing basis
- traveler pricing
- date availability
- slot structure
- blackout rules
- languages
- pickup / meeting configuration
- booking questions
- add-ons
- policy rules

This is the main structural rule of the new admin.

---

## 3. Locked ownership model

## 3.1 Product owns

### Identity & taxonomy
- title
- slug
- category
- destination / location
- status
- product type template

### Shared marketing summary
- subtitle / short summary
- manual marketing duration
- reserve now, pay later

### Media
- hero image
- gallery
- video

### Shared experience content
- highlights
- full description
- includes
- excludes
- important information

### Experience narrative
- itinerary
- stop descriptions
- route overview

### Merchandising / SEO
- badges
- featured flags
- priority
- meta title
- meta description

### Product-level derived summaries (read-only)
- from price = lowest active option price
- aggregated language summary from all active options
- aggregated logistics summary from all active options
- aggregated cancellation summary from all active options

## 3.2 Product does **not** own
- editable price
- pricing basis
- booking questions
- add-ons
- pickup configuration
- meeting points
- operational languages
- operational cancellation policy
- schedule / slot logic

## 3.3 Option owns

### Identity
- title
- variant label
- default flag
- status
- sort order

### Pricing
- pricing basis
- traveler pricing
- capacity-band pricing
- pricing tiers
- original / compare-at price if used
- date-based pricing blocks

### Scheduling
- slot templates
- season plans
- active dates
- blackout rules
- booking cutoff

### Languages
- selected languages
- per-language mode checkboxes:
  - in-person
  - audio
  - written
- generated language summary

### Logistics
- pickup enabled or not
- pickup zones for this option
- zone surcharge if needed
- meeting point records for this option
- one logistics mode only per option:
  - pickup
  - meeting point
- no mixed pickup + meeting mode in v1

### Booking input
- option-level booking questions
- system-generated logistics fields

### Add-ons
- option-only add-ons

### Policy
- cancellation rule
- late-arrival rule
- weather note
- accessibility note

---

## 4. Product vs option modeling rules

## 4.1 Create a new option when the variation changes the commercial or operational identity

Examples:
- 1-hour vs 2-hour
- shared vs private
- different pricing basis
- different service type
- different route / package structure
- airport transfer variant
- charter vs ticketed departure
- capacity-banded private service

## 4.2 Keep the variation inside the same option when it is part of the same sellable posture

Examples:
- morning / afternoon / sunset / night time slots
- pickup availability differences
- language coverage
- seasonal date availability
- seasonal pricing blocks
- meal / lunch / transfer sold as add-ons

## 4.3 Locked interpretations
- 1-hour and 2-hour = separate options
- sunset and night = time slots, not separate options
- shared and private = separate options
- language differences = inside one option
- pickup difference = inside the same option
- meal included = add-on, not a new option

---

## 5. Product creation flow

## 5.1 New creation flow
Replace the current wizard with a much shorter shell-first flow.

### Step 1 — Create product shell
Required:
- title
- category
- destination / location

System defaults:
- draft status
- empty product shell

Not required at creation:
- itinerary
- media
- highlights
- description

### Step 2 — Force first option creation immediately
As soon as the product shell is created, the system must open **Create First Option**.

A product cannot remain without at least one option.

### Step 3 — Create first option before returning to full product editing
Minimum first-option fields:
- option title
- pricing basis
- at least one price
- at least one date plan
- at least one slot

### Step 4 — Return to product editor
After the first option exists, continue product editing:
- media
- summary
- highlights
- description
- itinerary
- important information
- SEO

---

## 6. Product editor order

The product editor should become almost purely marketing/content.

1. Basics  
2. Summary & trust  
3. Media  
4. Highlights  
5. Description  
6. Includes / excludes  
7. Itinerary  
8. Important information  
9. Merchandising & SEO  
10. Options overview  

### Product editor read-only panels
- lowest active option price
- active option count
- aggregated language summary
- aggregated logistics summary
- aggregated cancellation summary

### Remove from product editor
- price inputs
- pricing type
- meeting points
- pickup rules
- booking questions
- add-ons
- operational languages
- operational cancellation settings

---

## 7. Option editor order

The option editor becomes the operational center.

1. Identity  
2. Pricing basis & traveler types  
3. Scheduling & date plans  
4. Time slots  
5. Pricing tiers & date-based pricing  
6. Languages  
7. Meeting / pickup  
8. Booking questions  
9. Add-ons  
10. Policy  

---

## 8. Option editor details

## 8.1 Identity
Fields:
- title
- variant label
- default option toggle
- draft / active status
- sort order

Rules:
- one title is enough
- variant label should stay lightweight
- there can be no default option while everything is still in draft
- if a second default is attempted, block save

## 8.2 Pricing basis & traveler types

### Supported pricing bases in v1
- per person
- per group
- per vehicle
- per boat
- per table
- per package
- per hour

Rules:
- pricing basis is selected per option
- one option cannot mix pricing bases
- if pricing basis differs, create a separate option

### Traveler categories in v1
- adult
- child
- infant
- senior
- youth

Rules:
- age ranges are global, not option-owned
- infant can be free
- child must be accompanied by adult
- no adult-only options in v1
- no minimum age restriction in v1

## 8.3 Scheduling & date plans
Scheduling is fully manual and date-based.

Each option must support:
- reusable season plans
- manual date blocks
- monthly / yearly applicability
- booking cutoff in hours before departure
- blackout dates at option level

Rules:
- availability is always based on date
- if no active date block matches, the option is unavailable
- no slot-level seasonal availability logic in v1
- no weekend-only pricing model in v1
- no holiday / special-event override in v1

## 8.4 Time slots
Slots stay inside the option.

Each slot supports:
- label
- start time
- duration
- boarding lead time
- check-in cutoff / closing minutes

Rules:
- slot templates are option-level
- slot templates may be reusable across options
- duration can vary by slot inside the same option
- sunset / night remain slots, not new options
- no slot-level capacity override in v1
- no slot-level price override in v1

## 8.5 Pricing tiers & date-based pricing

### Market-aligned recommendation for SeaLand
Use a structured pricing model with:
1. base pricing by option
2. traveler pricing
3. selected-category tier rules
4. date-based pricing blocks
5. optional compare-at/original price for merchandising only

### Source of truth rule
The real source of truth is:
- option price structure
- traveler price structure
- date-based pricing blocks
- selected-category tier rules

### Original / compare-at price rule
If original price is shown, it should be:
- optional
- merchandising-only
- never the true source of operational pricing

### What pricing tiers include in SeaLand
- traveler category rows
- party-size discounts
- group-size bands
- seasonal price blocks
- quantity-based adjustments for selected categories

### Tier behavior
- tiers can apply to selected categories only
- no minimum-participant departure logic in v1
- no “departure only runs if X people book” logic in v1

### Date-based pricing behavior
Supported:
- date blocks
- monthly plans
- yearly plans

Not supported in v1:
- weekend pricing inside a date block
- holiday override inside a date block
- slot-level price override

## 8.6 Languages
Languages are informational only.

Each selected language should support checkboxes for:
- in-person
- audio
- written

Rules:
- no language-by-slot in v1
- no separate greeting language field
- language summary should be auto-generated from structured fields

## 8.7 Meeting / pickup

### Core rule
Each option can use only one logistics mode in v1:
- pickup
- meeting point

No mixed mode in v1.

### Pickup
Pickup zones are global and fixed across products.

An option with pickup enabled should support:
- one or more pickup zones
- optional surcharge per zone
- hotel name requirement
- hotel address requirement
- optional room / extra note field

Rules:
- pickup zones do not vary by product structure
- pickup zones are structured, not free-text selection
- pickup timing is not stored as a structured zone rule in v1; it can be conveyed after booking
- zone ordering is not needed in v1
- translations for zones can come later

### Meeting points
Meeting points are option-inline in v1.

Each meeting point should support:
- editable text label / address field
- Google Maps autocomplete
- Google Maps clickable destination

Rules:
- no lat/lng storage in v1
- no time-slot-specific meeting note in v1
- no seasonal meeting note in v1
- multiple meeting points may exist
- meeting-point choice is informational only in v1

## 8.8 Booking questions
Booking questions are option-only.

### Best v1 field types
- short text
- long text
- single select
- yes / no

Rules:
- only required questions are shown to the customer
- all questions are per booking, not per traveler
- no validation engine in v1 beyond required/not required
- conditional visibility is supported when driven by option settings
- admins must be prevented from manually duplicating logistics questions already generated by pickup settings

### System-generated logistics questions
If pickup is enabled, generate structured required checkout fields automatically:
- pickup zone
- hotel name
- hotel address

Do not make admins manually recreate these.

## 8.9 Add-ons
Add-ons remain option-only and inline.

Supported models:
- per person
- per booking
- quantity-based

Rules:
- add-ons are optional only in v1
- no add-on dependency by slot, traveler category, or season in v1
- add-ons are not reused globally in v1
- option duplication does not automatically need to copy add-ons unless product logic requires it later

## 8.10 Policy
Policy is structured first.

### Cancellation
Recommendation for product-level display summary:
- if all active options share the same structured cancellation rule, show the exact rule at product level
- otherwise show: **Cancellation policy varies by option**

Option-level cancellation should use only:
- free cancellation until X hours before departure

No partial-refund matrix in v1.

### Late arrival
Structured choice supported in v1.

### Weather note
Free text only.

### Accessibility note
Free text only.

### ID / passport
Not needed in v1.

### Policy library decision
For simplicity, keep policy editing inline in options for v1.

---

## 9. Global reusable modules in v1

To keep the panel simpler, only some objects should be global in phase 1.

## 9.1 Global from day one
### Pickup Zones
Dedicated module.

Editable by:
- admin
- super-admin
- catalog manager

Each zone supports:
- name
- Google-map-based editable location
- map polygon or center pin
- optional default surcharge support

### Age Ranges
Dedicated global configuration.

Bands:
- adult
- child
- infant
- senior
- youth

### Season Plans
First-class reusable objects in v1.

Support:
- label
- date range
- monthly/yearly applicability

### Season Presets
Reusable presets for:
- winter
- spring
- summer
- autumn

## 9.2 Keep inline for simplicity in v1
- meeting points
- booking questions
- add-ons
- policy content
- slot templates

---

## 10. Storefront-facing data implications that affect admin modeling

Even though this phase is admin-focused, these rules must shape the data structure.

## 10.1 Product logistics summary
Product summary should be derived automatically from options.

Recommended product summary language:
- **Pickup available on selected options**

## 10.2 Meeting points on PDP
When options have different meeting points, storefront can show duplicated clickable Google Maps links rather than trying to flatten them too aggressively.

If duplicates are truly identical, deduplicate visually.

## 10.3 Pickup zones on PDP
Since pickup zones do not vary structurally between options, storefront should rely on selected-option behavior for operational detail.

## 10.4 Option cards
Option cards should show:
- pickup available
- key meeting area or meeting-point note
- both where relevant

## 10.5 Schedule summary on option cards
Best approach:
- show a schedule summary, not the first available slot
- first available slot is too date-dependent and unstable for catalog card presentation

## 10.6 Multiple meeting points
If an option has multiple meeting points, checkout should allow choice only if later required by storefront.
In v1 admin modeling, the data can support multiple meeting points even though current choice behavior is informational.

---

## 11. Minimal publish / validation logic

The current requirement is intentionally light.

## 11.1 Product publish blockers in v1
Only block product publish for:
- missing hero image

Do not block product publish yet for:
- missing itinerary
- missing highlights
- missing active option count beyond the creation rule

## 11.2 Option publish blockers in v1
Recommended minimum blockers:
- missing option title
- missing pricing basis
- missing valid price structure
- missing active date plan
- missing at least one slot
- missing logistics mode
- pickup enabled but no pickup zone assigned
- pickup enabled but system-required hotel fields not generated

Do not block option publish yet for:
- missing summary bullets
- missing language setup
- missing cancellation text beyond structured required field

## 11.3 Default option rule
There may be no default option while the product is still in draft.

If a second default is attempted, block save.

---

## 12. Duplication / cloning rules

Supported in v1:
- duplicate product
- duplicate option
- duplicate season plan
- duplicate slot template

### Option duplication
Copy everything by default.

### Product duplication
Do **not** duplicate all options automatically in v1.

### Date shifting on clone
Not needed in v1.

---

## 13. Roles and permissions

All admin users can work across the same panel for now.

No role separation is needed between:
- content editing
- pricing/schedule editing
- publishing

Pickup zones can be edited by:
- admin
- super-admin
- catalog manager

---

## 14. Migration stance from the current panel

### Product-level fields to keep in backend temporarily but remove from UI
- price
- pricing type
- booking questions
- add-ons
- meeting info

### Migration approach
- remove these fields from the new UI
- migrate product-level booking questions, add-ons, and meeting info into options automatically
- apply migration to all products, even if they do not yet have options
- since the catalog is still not finalized, no formal migration reporting is required

### Special case note
Only one current tour has an option, so cleanup can remain pragmatic.

---

## 15. Booking/reporting data shape to preserve

Even though reporting is not a main phase-1 screen, the booking model should store enough structured data now.

Recommended booking snapshot fields:
- product ID
- option ID
- slot label / start time
- pickup mode or meeting mode
- pickup zone if selected
- hotel name
- hotel address
- selected meeting point if later chosen
- selected add-ons
- final resolved price snapshot
- structured cancellation snapshot

Current reporting priority:
- product-level reporting only

No manifest or slot-ops UI is required in this phase.

---

## 16. Final locked implementation decisions

### 16.1 Product editor
Product editor becomes almost purely marketing/content.

### 16.2 Option editor
Option editor becomes the single source of truth for all booking-critical data.

### 16.3 Pickup zones
Pickup zones are managed in a separate global module from day one.

### 16.4 Meeting points
Meeting points stay option-inline in v1.

### 16.5 Season plans
Season plans are first-class objects in v1.

### 16.6 Slot-level overrides
No slot-level price override in v1.  
No slot-level capacity override in v1.

### 16.7 Languages
No language-by-slot in v1.

### 16.8 Checkout dependency
If pickup is enabled:
- pickup zone is required
- hotel name is required
- hotel address is required

### 16.9 Wizard replacement
Replace the current product creation wizard in the first refactor.

---

## 17. Recommended implementation order

### Phase 1 — Foundation
- replace new product wizard
- split product editor vs option editor ownership cleanly
- remove product-level operational fields from UI
- add forced first-option creation flow

### Phase 2 — Global modules
- pickup zones module
- age ranges module
- season plans module
- season presets

### Phase 3 — Option operational rebuild
- pricing basis
- traveler pricing
- date plans
- slots
- languages
- logistics
- booking questions
- add-ons
- policy

### Phase 4 — Derived product summaries
- from price
- aggregated languages
- aggregated logistics
- aggregated cancellation summary

### Phase 5 — Minimal publish validation
- hero-image product block
- option minimum-sellability blocks

---

## 18. Final principle

The final super-admin should follow this rule everywhere:

**Product sells the story. Option sells the operation.**

That is the cleanest way to keep SeaLand flexible enough for real-world pricing and scheduling without dragging OTA distributor complexity into the first admin refactor.

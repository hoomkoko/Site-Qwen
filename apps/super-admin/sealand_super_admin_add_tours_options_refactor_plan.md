# SeaLand Super-Admin Refactor Plan — Add Tours & Options (Sealand Trips)

## Purpose

This document defines the implementation plan for refactoring the **super-admin “add tours and options” experience** for SeaLand trips.

It is written from three angles at once:

- **Senior Full-Stack Developer** — reduce duplication, clarify ownership, and make the system maintainable
- **Marketing Engineer** — make authoring produce better storefront conversion assets and cleaner OTA-ready content
- **Staff Architect** — align data model, UX flow, admin surfaces, and rollout strategy into one scalable system

This plan is intentionally scoped to **SeaLand trips first**, but the architecture is designed so it can later support other activity types without another rewrite.

---

## Executive Summary

The current admin has **strong primitives but weak orchestration**.

From direct inspection of the uploaded `src.zip`, the system already includes valuable building blocks such as:

- a guided tour studio workspace
- tab navigation and section cards
- option drawer/editor
- media picker with filtering and asset flags
- Google Maps picker
- inline repeater tables for itinerary, meeting points, blackout dates, pricing tiers, add-ons, and booking questions
- preview and onboarding patterns

So this should **not** be treated as “throw it away and rebuild everything.”

The real problem is that the authoring experience is still fragmented:

- the **tour form mixes storefront data, internal metadata, merchandising, logistics, pricing, and content authoring**
- the **option form splits customer-facing option logic across too many sections**
- there are **overlapping fields at tour level and option level**
- there are **legacy aliases and duplicated mental models**
- the workflow does not mirror how admins think about building a sellable trip
- the workflow does not cleanly mirror the final storefront/PDP structure
- some sections still rely on **loose or inline-heavy presentation patterns**
- important decisions such as **default option, pricing posture, availability, cancellation, meeting logistics, and summary bullets** are present but not organized into a single sellable flow

The right move is:

> **Keep the existing foundation. Refactor the admin into a strict product-authoring system centered on: Tour → Options → Availability → Logistics → Trust/Content → Preview/QA.**

This aligns with the earlier SeaLand implementation direction that the admin should mirror the customer-facing PDP structure and strengthen option authoring, summary fields, media workflow, and QA gating. fileciteturn2file2 fileciteturn2file0

---

## 1. Current State Analysis

## 1.1 What exists today

From the uploaded codebase, the current super-admin tour authoring flow has these major surfaces:

- **Tour Studio Workspace**
  - top-level tab system
  - overview cards
  - right rail and preview patterns
  - onboarding strip
  - option drawer launch
- **Tour editor form**
  - Basics
  - Taxonomy
  - Media
  - Pricing & Availability
  - Meeting Point / Itinerary / Content
  - Options summary
  - Homepage & Merchandising
  - Preview / publish-related status
- **Option editor form**
  - Identity
  - Availability
  - Pricing
  - Languages
  - Commercial notes
  - Policy overrides
- **New tour wizard**
  - basic info
  - category/destination
  - images
  - first option
  - meeting point
  - review/create

The important observation is that the system already has **good components**, but the **information architecture is not yet coherent**.

---

## 1.2 Current UX and architecture problems

### A. The authoring model is split by implementation convenience, not by admin intent

Right now, fields are grouped according to how the code evolved, not how an admin actually builds a trip.

Examples from direct code inspection:

- `tour-studio-tab-defs.ts` groups the workspace into:
  - Overview
  - Pricing
  - Schedule
  - Media
  - Options
  - SEO & Merch
  - Publish

That sounds clean at first, but the underlying form still spreads related data across multiple sections and aliases.

---

### B. The tour editor still contains overlapping/legacy section models

The tour form defines canonical sections like:

- basics
- media
- itinerary
- meeting-point
- pricing-availability
- options
- preview
- homepage-merchandising

But it also supports legacy aliases like:

- taxonomy
- commercials
- logistics
- content
- quality
- seo
- publish

This creates a real risk that the UI, URLs, completion logic, and developer mental model drift apart.

**Impact:** admins get one flow, developers debug another flow, and QA has to mentally translate both.

---

### C. Related data is separated in ways that create unnecessary confusion

Examples found in the current form structure:

#### Tour level
- **Basics** contains title, subtitle, slug, dates, duration
- **Taxonomy** also lives under the same mental area, but as a separate section
- **Meeting type / pickup details / arrival guidance** live in the meeting/logistics area
- **Itinerary** is colocated with meeting logic
- **Content** includes:
  - short description
  - long description
  - highlights
  - inclusions
  - exclusions
  - important info
  - trust labels
  - marketing badges
  - what to bring / not allowed / not suitable / know before you go
- **Pricing & Availability** includes:
  - base price
  - adult/child/infant pricing
  - pricing model
  - OTA price
  - booking questions
  - add-ons
  - option summary list

This is too much mixed responsibility inside one flow.

#### Option level
The option editor fragments a single sellable option into six separate places:

- **Identity**:
  - title
  - description
  - default/popular
  - pricing type
- **Availability**:
  - recurrence
  - blackout dates
  - capacity
  - slot overrides
- **Pricing**:
  - adult/child/original/discount
  - pricing tiers
  - channel pricing override
  - meeting point note
- **Languages**:
  - languages
  - time slots
  - required questions
  - conditional questions
- **Commercial notes**:
  - summary bullets
  - who it is for
  - duration override
  - badge override
  - difference from base
  - availability note
  - CTA copy
  - add-ons
- **Policy overrides**:
  - cancellation hours
  - refund windows
  - policy copy

This fragmentation is one of the biggest causes of confusion.

**Impact:** admins must remember where a field “probably lives” instead of being guided through a logical product flow.

---

### D. The same concepts appear at multiple levels without clear precedence

The current system shows signs of duplication or near-duplication in these areas:

- pricing at tour level **and** option level
- cancellation data at option level **and** about-activity / trust copy at tour level
- logistics fields at tour level **and** meeting notes at option level
- summary / merchandising badges in multiple places
- booking questions at tour level and option-level question sets
- time-slot posture split between option schedule and option language section
- content/important-info/trust-label authoring mixed in the tour form without a normalized storefront summary model

Not all of these are inherently wrong. Some need inheritance. But today the UI does not make precedence obvious.

**Impact:** duplicated work, contradictory data, broken publish confidence, and “which field actually wins?” uncertainty.

---

### E. The section model has internal duplication signals

During inspection of `tour-studio-section-cards.ts`, the `itinerary` form section is represented in two different overview cards:

- one as **Experience Content**
- one as **Itinerary**

That is a sign the UI is already compensating for unclear structure.

**Impact:** the admin flow is trying to describe two jobs with one section id.

---

### F. Option architecture is present, but not yet merchandising-first

The current option system is actually close to useful. It already includes:

- default option flag
- popular option flag
- sort order
- languages
- time slots
- availability note
- blackout dates
- pricing tiers
- add-ons
- required and conditional questions
- policy overrides

But it is still too form-heavy and not yet structured around one key admin question:

> “Can I quickly create, compare, and publish a clear set of bookable variants?”

That is the bar set by stronger OTA tooling patterns.

---

### G. Media workflow is partially improved, but still not fully outcome-oriented

The codebase already includes a visual media picker with filters like hero-ready, vertical-ready, needs-review, duplicate-watch, and usage count. That is good and should be preserved.

But the overall admin workflow still needs:

- true gallery ordering clarity
- hero/secondary slot logic
- storefront gallery preview
- image quality guardrails at the authoring step
- clearer relation between hero, listing card image, and PDP gallery state

---

### H. Some implementation details show the experience is still mid-transition

Observed patterns include:

- inline-style usage in important areas
- alias-based section routing
- publish/readiness indicators that do not always reflect real sellability
- option readiness not fully tied to storefront completeness
- heavy use of long textareas where structured sub-fields would be safer

That means the system is functional, but still halfway between a generic admin form and a real travel product studio.

---

## 1.3 Primary sources of admin confusion

The current super-admin is likely confusing administrators in these exact moments:

1. **Creating a tour**
   - they do not know which fields are mandatory now vs later
   - they create a tour, but still need to switch mental context to options, media, and schedule

2. **Understanding tour vs option ownership**
   - does cancellation belong to tour or option?
   - does meeting point belong to tour or option?
   - is the price on the tour the real price, or is the option price the real price?

3. **Managing options**
   - options are editable, but the editing mental model is split across Identity / Availability / Languages / Commercial Notes / Policy Overrides
   - the actual storefront difference between two options is not shown strongly enough

4. **Managing availability**
   - recurrence, time slots, blackout dates, capacity, release windows, and booking cutoffs are all present, but not sequenced in a simple operational flow

5. **Managing logistics**
   - tour-level meeting/pickup and option-level notes can create contradiction
   - the admin is not guided toward one reusable logistics source of truth

6. **Authoring conversion content**
   - highlights, trust labels, marketing badges, about-activity labels, summary bullets, and differences-from-base exist, but are not curated into one unified storefront story

7. **Publish confidence**
   - readiness/warnings exist, but they are not yet strict enough to block contradictory or incomplete sellable states

---

## 1.4 Current-state diagnosis

The current interface should be described as:

> **feature-rich but workflow-poor**

That is why admins feel friction even though the codebase already contains many advanced primitives.

---

## 2. Competitive Analysis and Best Practices

This section uses official platform resources and specifications as benchmark signals for how strong tours/options systems behave.

## 2.1 GetYourGuide patterns worth adopting

GetYourGuide’s supplier flow explicitly treats **Options** as a first-class layer inside product management: from product editing, the user goes to the **Options section**, then into **Availability & Pricing** from a left-side menu. citeturn858729view0

GetYourGuide also supports operational editing by filtering availability by **product, option, or date**, then adjusting vacancies or blocking/unblocking specific slots. citeturn858729view2

Most importantly, GetYourGuide explicitly warns suppliers **not** to create new options for minor pricing or availability changes, and to use **add-ons** for very small upgrades instead of option sprawl. citeturn858729view1

### Best-practice takeaways for SeaLand
- options must be first-class, but not overused
- availability must be editable at the **option/date/slot** level
- small upsells should be modeled as add-ons, not new variants
- the admin should distinguish:
  - **new option**
  - **new add-on**
  - **simple schedule/pricing change**

---

## 2.2 Viator patterns worth adopting

Viator defines a **bookable item** as the combination of **product code + product option + departure date + start time**. citeturn858729view7

Viator also emphasizes that booking questions matter commercially: it states that **more than 50% of Viator products contain booking questions**, and those questions can be required at **product level**, **per traveler**, **per booking**, or conditionally, with validation expectations on the implementer side. citeturn858729view3

Viator pricing guidance is also explicit that price should be calculable for a specific **date, product option, start time, and passenger mix**. citeturn858729view6

### Best-practice takeaways for SeaLand
- a sellable unit must be clearly modeled as:
  - **tour**
  - **option**
  - **date**
  - **start time**
  - **passenger mix**
- booking questions must be structured, typed, and validated
- option-level commercial differentiation should be operational, not only textual
- pricing logic must be compatible with date/time/passenger-level calculation

---

## 2.3 Klook patterns worth adopting

Klook’s API/spec emphasizes that its platform supports both **bulk and real-time retrieval** of product content, availability, and pricing, with **dynamic pricing calculations for different traveler types and product options**. citeturn728265view2

Klook’s product specification also requires a unique product id, defines strong availability concepts, and states that products include an array of **options**, with fields like:
- instant confirmation
- availability required
- availability type such as `START_TIME` vs `OPENING_HOURS`
- redemption and delivery methods
- option-level start times
- cancellation cutoff
- unit restrictions citeturn858729view4

### Best-practice takeaways for SeaLand
- option modeling should support both:
  - fixed departure/start-time activities
  - open-date / opening-hours style products later
- traveler-type pricing and delivery state should be modeled clearly
- instant confirmation, delivery format, and redemption expectations are not “extra metadata”; they are core sellability signals
- availability model should be explicit, not inferred from random fields

---

## 2.4 Cross-platform patterns that SeaLand should adopt

Across GYG, Viator, and Klook, the consistent patterns are:

- **one product can have multiple options**
- **availability belongs to option + date + time logic**
- **pricing belongs to option + traveler mix**
- **booking questions are structured**
- **small differences should not create option sprawl**
- **important sellability signals are typed, not hidden inside long textareas**
- **operators need fast slot/block/capacity management**
- **admin tooling should reinforce storefront quality, not merely store data**

These patterns fit SeaLand’s trips very well.

---

## 3. Proposed Enhancements and Solutions

## 3.1 Product authoring model to adopt

SeaLand should formalize the authoring model as:

### Level 1 — Tour (the parent product)
Owns:
- identity
- destination/category/taxonomy
- core description
- gallery/media
- global meeting/logistics defaults
- trust labels and about-activity defaults
- itinerary/content
- SEO/merchandising
- publish state

### Level 2 — Option (the sellable variant)
Owns:
- title
- short description
- summary bullets
- default/popular flags
- duration override when necessary
- language availability
- start-time posture
- option-level availability note
- option-level cancellation override when necessary
- option-level price posture
- option-level traveler pricing tiers
- option-level questions and add-ons
- option-level meeting override only when it truly differs from the parent

### Level 3 — Availability instance
Owns:
- recurrence
- date windows
- blackout dates
- slot capacity
- per-slot overrides
- booking cutoff
- release window

### Level 4 — Booking request
Owns:
- selected option
- selected date
- selected time
- passenger mix
- add-ons
- booking question answers
- pickup answers if needed

This removes ambiguity.

---

## 3.2 Data model refinement

## Current issue
Tour- and option-level data are too loosely defined in the UI.

## Proposed normalized model

```ts
type TourAuthoringModel = {
  id: string
  status: 'draft' | 'active' | 'inactive'
  title: string
  internalTitle?: string | null
  slug: string
  subtitle?: string | null
  referenceCode?: string | null

  taxonomy: {
    categoryId: string | null
    destinationId: string | null
    locationId: string | null
    tags: string[]
    pickupClassification?: string | null
    travelerSegments: string[]
    seasonalTags: string[]
    activityStyles: string[]
  }

  media: {
    heroImageId?: string | null
    galleryImageIds: string[]
    videoUrl?: string | null
    altPolicy?: 'manual' | 'generated'
  }

  summary: {
    shortDescription?: string | null
    durationLabel?: string | null
    ticketTypeLabel?: string | null
    confirmationLabel?: string | null
    accessibilityLabel?: string | null
    trustLabels: string[]
    marketingBadges: string[]
  }

  aboutActivity: {
    freeCancellation: boolean
    reserveNowPayLater: boolean
    guideLabel?: string | null
    pickupLabel?: string | null
  }

  logistics: {
    meetingType: 'MEETING_POINT' | 'PICKUP_ONLY' | 'MEET_OR_PICKUP' | 'CUSTOM'
    pickupDetails?: string | null
    arrivalGuidance?: string | null
    pickupTimingOffsetMinutes?: number | null
    customPickupEnabled: boolean
    endsAtMeetingPoint: boolean
    meetingPoints: MeetingPoint[]
  }

  content: {
    description: string
    highlights: string[]
    includes: string[]
    excludes: string[]
    important: {
      whatToBring: string[]
      notAllowed: string[]
      notSuitableFor: string[]
      knowBeforeYouGo: string[]
    }
    faqs: FaqItem[]
    itinerary: ItineraryStop[]
  }

  merchandising: {
    isFeatured: boolean
    badge?: string | null
    customTag?: string | null
    metaTitle?: string | null
    metaDescription?: string | null
  }
}

type TourOptionModel = {
  id: string
  tourId: string
  status: 'draft' | 'active' | 'inactive'
  title: string
  internalLabel?: string | null
  shortDescription?: string | null

  flags: {
    isDefault: boolean
    isPopular: boolean
    isPrivate: boolean
    isPremium: boolean
  }

  merchandising: {
    summaryBullets: string[]
    whoItIsFor?: string | null
    variantLabel?: string | null
    badgeOverride?: string | null
    differenceFromBase?: string | null
    ctaCopy?: string | null
  }

  pricing: {
    pricingType: 'PER_PERSON' | 'PER_GROUP' | 'PER_HOUR'
    basePrice: number
    childPrice?: number | null
    infantPrice?: number | null
    originalPrice?: number | null
    discountPct?: number | null
    pricingTiers: PricingTier[]
    channelOverrides: ChannelPriceOverride[]
  }

  operations: {
    timezone: string
    availabilityType: 'START_TIME' | 'OPENING_HOURS'
    recurrence: RecurrenceRule
    operatingWindows: OperatingWindow[]
    blackoutDates: BlackoutRange[]
    timeSlots: string[]
    capacity: CapacityRules
    slotOverrides: SlotOverride[]
    bookingCutoffHours?: number | null
    releaseWindowHours?: number | null
    availabilityNote?: string | null
  }

  guestExperience: {
    languages: string[]
    guideModeNotes?: string | null
    requiredQuestions: BookingQuestion[]
    conditionalQuestions: ConditionalBookingQuestion[]
    addons: OptionAddon[]
  }

  policy: {
    cancellationMode: 'INHERIT_TOUR' | 'CUSTOM'
    cancellationHours?: number | null
    freeCancelHours?: number | null
    partialRefundHours?: number | null
    partialRefundPct?: number | null
    noRefundHours?: number | null
    weatherPolicy?: string | null
    childPolicy?: string | null
    accessibilityPolicy?: string | null
    lateArrivalPolicy?: string | null
    idRequirements?: string | null
    reschedulePolicy?: string | null
  }

  logisticsOverride?: {
    meetingSummary?: string | null
    meetingPointNote?: string | null
    pickupOverride?: string | null
  } | null
}
```

---

## 3.3 Clear inheritance rules

To eliminate confusion, SeaLand should enforce these rules:

### Tour-level defaults
Use for:
- main logistics posture
- standard cancellation policy
- general guide/pickup/trust language
- main content and media
- canonical itinerary
- canonical SEO and merchandising

### Option-level override only when the option truly differs
Allowed for:
- price
- time slots
- schedule
- languages
- traveler mix
- availability note
- cancellation summary if genuinely different
- meeting/logistics note only if genuinely different

### Explicit precedence
- **option overrides tour**
- if no option override exists, **tour default applies**
- the UI must display this inheritance clearly with labels like:
  - “Inherited from tour”
  - “Custom for this option”

---

## 3.4 New admin information architecture

The admin must mirror how an operator thinks.

## Proposed top-level authoring flow

1. **Basics**
2. **Media**
3. **Variants & Pricing**
4. **Availability**
5. **Logistics**
6. **About this activity**
7. **Content**
8. **Important info**
9. **SEO & Merchandising**
10. **Preview & QA**

This directly aligns with the earlier SeaLand recommendation that the admin flow should mirror the customer PDP structure and include controlled fields for “About this activity,” option summaries, media preview, and QA gating. fileciteturn2file0

---

## 3.5 Tour editor redesign

## New tab structure

### 1. Basics
Contains:
- public title
- internal title
- status
- slug
- subtitle
- reference code
- category / destination / location
- duration label / duration hours
- traveler segment tags
- activity style tags
- seasonal tags

### 2. Media
Contains:
- hero image
- gallery
- optional video
- ordering
- asset quality flags
- real storefront preview of gallery composition

### 3. Variants & Pricing
Contains:
- base commercial posture
- option list
- default option
- option ordering
- pricing strategy notes
- channel posture
- duplicate option
- completeness score per option

### 4. Availability
Contains:
- sellable default option state summary
- schedule health
- blackout overview
- option/date/slot operational dashboard
- quick actions: block, unblock, adjust capacity

### 5. Logistics
Contains:
- meeting type
- pickup settings
- meeting points
- map
- arrival guidance
- pickup timing offset
- custom pickup toggle
- end-at-meeting-point toggle

### 6. About this activity
Contains only controlled storefront trust facts:
- cancellation label
- reserve now pay later
- duration label
- guide label
- ticket type
- confirmation label
- pickup label
- accessibility label

### 7. Content
Contains:
- short description
- long description
- highlights
- includes
- excludes
- FAQ
- itinerary

### 8. Important info
Contains:
- what to bring
- not allowed
- not suitable for
- know before you go

### 9. SEO & Merchandising
Contains:
- featured toggle
- badge/tag
- meta title/description
- homepage and listing posture
- campaign or seasonal merchandising hooks

### 10. Preview & QA
Contains:
- desktop PDP preview
- mobile PDP preview
- listing card preview
- checkout summary preview
- publish blockers
- warnings
- content score
- option consistency checker

---

## 3.6 Option editor redesign

The current option editor should be collapsed into **four** real jobs instead of six fragmented ones.

## Proposed option tabs

### 1. Identity & Sellability
- public title
- internal label
- short description
- default option
- popular option
- private flag
- premium flag
- summary bullets
- who it is for
- difference from base
- badge override
- CTA copy

### 2. Pricing & Guests
- pricing type
- base price
- child / infant / original / discount
- pricing tiers
- passenger restrictions
- add-ons
- channel pricing override

### 3. Schedule & Operations
- timezone
- availability type
- recurrence
- recurring days
- operating windows
- blackout dates
- time slots
- capacity mode
- min/max guests
- slot overrides
- booking cutoff
- release window
- availability note

### 4. Languages, Questions & Policies
- languages
- guide mode notes
- required questions
- conditional questions
- policy inheritance/custom mode
- cancellation settings
- late-arrival/weather/ID rules
- logistics override only when required

This re-groups the current scattered fields into something an admin can understand in one pass.

---

## 3.7 Feature consolidation plan

## Remove or deprecate in Phase 1
- legacy section alias routing for old tab/section names
- duplicated readiness semantics that do not match sellability
- “marketing badges” as freeform textarea in the main content flow
- “trust labels” as generic freeform textarea in the main content flow
- mixed location/logistics notes that do not have defined ownership
- option-level meeting note inside the pricing section
- time-slot posture inside the languages section

## Replace with
- typed fields
- grouped operational sections
- inheritance-aware UI
- option completeness scoring
- storefront preview blocks
- explicit override chips

---

## 3.8 Conditional logic and dynamic form behavior

The new admin should actively reduce clutter.

### Tour form conditional behavior
- if meeting type is `PICKUP_ONLY`, de-emphasize meeting-point list
- if meeting type is `MEETING_POINT`, hide pickup-only configuration
- if custom pickup disabled, suppress custom pickup text inputs
- if no video is set, hide video preview block
- if not featured, collapse homepage merchandising extras

### Option form conditional behavior
- if pricing type is `PER_GROUP`, de-emphasize age-band passenger pricing
- if availability type is `OPENING_HOURS`, hide strict start-time UI
- if cancellation mode is inherit, collapse all custom cancellation fields
- if no logistics override, show tour logistics preview instead of blank inputs
- if no conditional questions, suppress conditional-question summary row
- if one-option tour, auto-mark that option as default and prevent conflicting default states

---

## 3.9 UX improvements that should be implemented

### A. Stronger inline feedback
- required fields marked clearly
- validation near field + in section summary
- preview of effective value when a field is inherited
- visible explanation when a publish blocker exists

### B. Better option management
- reorder options with drag-and-drop
- duplicate option action
- compare two options side-by-side
- show exactly which storefront summary bullets differ

### C. Stronger media workflow
- drag-and-drop gallery reordering
- hero designation
- thumbnail crop preview
- duplicate asset warnings
- quality warnings before publish

### D. Operational efficiency
- quick slot editing
- bulk blackout date entry
- clone schedule from another option
- clone policy from default option
- copy/paste itinerary stops

### E. Accessibility and ergonomics
- keyboard-friendly nav
- consistent focus order
- clear headings
- large enough action targets
- mobile-usable drawer patterns for dense forms

---

## 4. Technical Implementation Strategy

## 4.1 Architecture principles

1. **Do not rewrite the domain unnecessarily**
2. **Normalize authoring state**
3. **Separate tour-level and option-level ownership**
4. **Use inheritance rather than duplication**
5. **Make preview a first-class consumer of the same normalized state**
6. **Treat publish readiness as data integrity + sellability integrity**

---

## 4.2 Front-end strategy

Retain and build on the current Next.js/React admin.

### Keep and reuse
- `TourStudioWorkspace`
- `TourStudioTabNav`
- `OptionStudioDrawer`
- `MediaPickerField`
- `GoogleMapsPicker`
- `InlineRepeaterTable`
- `TimeSlotList`
- `LanguageMultiSelect`
- `OperatingWindowBuilder`
- existing toast / unsaved changes / preview patterns

### Refactor
- `tour-studio-editor-form.tsx`
- `option-studio-editor-form.tsx`
- section-card definitions
- tab mapping logic
- readiness logic
- preview composition logic

### Add
- normalized form adapters
- inheritance indicator components
- option completeness meter
- contradiction checker
- storefront preview fragments
- bulk availability editor
- compare-options modal/panel

---

## 4.3 Back-end / schema strategy

### Keep
- current tour and option foundation
- current media library foundation
- current studio data retrieval model

### Add or normalize
- explicit tour-vs-option ownership metadata
- normalized option summary model
- normalized about-activity model
- structured important-info model
- structured logistics override model
- typed merchandising badges
- publish blocker calculation service
- consistency validation service

### Migration rule
Backward compatibility should be handled through adapter functions:
- old freeform fields map into new typed fields
- legacy fields remain readable during migration
- write path gradually switches to normalized model
- publish path uses normalized model once parity is confirmed

---

## 4.4 Recommended implementation slices

## Slice 1 — Structural cleanup
- remove legacy section alias dependence
- define final tab/section model
- unify completion state logic
- isolate tour-vs-option ownership rules

## Slice 2 — Tour editor IA rebuild
- move fields into new tab structure
- simplify content and logistics sections
- build “About this activity” as a typed block
- move important-info into its own controlled section

## Slice 3 — Option editor rebuild
- regroup fields into four tabs
- move time slots out of Languages into Schedule & Operations
- move meeting note out of Pricing
- move summary bullets into Identity & Sellability
- add inheritance indicators

## Slice 4 — Availability operations
- option/date/slot filter panel
- bulk slot/block/capacity actions
- schedule clone actions
- sellability health indicators

## Slice 5 — Preview + QA
- listing card preview
- PDP preview
- option compare preview
- checkout summary preview
- blocker/warning engine

## Slice 6 — Merchandising hardening
- controlled badge taxonomy
- homepage feature posture
- consistent trust/cancellation labels
- OTA-ready export mapping

---

## 4.5 Suggested component/file map

## Tour studio
- `src/components/studio/tour-studio-editor-form.tsx`
  - split into per-tab subcomponents
- `src/components/studio/tour-studio-tab-defs.ts`
  - replace old tab grouping
- `src/components/studio/tour-studio-section-cards.ts`
  - remove duplicate/overloaded section mapping
- `src/components/studio/tour-studio-workspace.tsx`
  - align onboarding and preview with new flow

## Option studio
- `src/components/studio/option-studio-editor-form.tsx`
  - split into four sub-panels
- `src/components/studio/option-studio-drawer.tsx`
  - add compare/duplicate/preview actions

## Workspace primitives
- `src/components/workspace/media-picker-field.tsx`
  - add gallery ordering and storefront preview hooks
- `src/components/workspace/time-slot-list.tsx`
  - strengthen time-slot semantics and validation
- `src/components/workspace/operating-window-builder.tsx`
  - align with option/date/slot logic
- `src/components/workspace/google-maps-picker.tsx`
  - attach directly to meeting-point cards and preview

## Data/model layer
- `src/lib/super-admin-studio-data.ts`
  - add normalized admin DTOs
- new normalization helpers, for example:
  - `src/lib/tour-authoring-normalizers.ts`
  - `src/lib/option-authoring-normalizers.ts`
  - `src/lib/tour-publish-readiness.ts`
  - `src/lib/option-consistency-checks.ts`

---

## 4.6 Technology and framework guidance

No language/database rewrite is required for this scope.

This plan is best executed by strengthening the existing stack and admin architecture rather than changing fundamentals.

Recommended UI approach:
- keep current design system and shared primitives
- continue using reusable form/workspace components
- add stricter typed schemas for authoring payloads
- use reducer/view-model patterns for complex authoring state
- use server-side normalization for preview/publish where possible

---

## 5. Testing and Validation

## 5.1 Unit testing

### Tour normalization
Test:
- legacy fields mapping into normalized model
- tour defaults
- about-activity normalization
- important-info bucketing
- badge normalization

### Option normalization
Test:
- inheritance from tour
- option override precedence
- summary bullet normalization
- pricing tier validation
- schedule validation
- cancellation-mode behavior

### Readiness rules
Test:
- cannot publish without:
  - title
  - slug
  - hero image
  - at least one active option
  - one default option
  - one sellable price path
  - one valid schedule path
  - logistics defined
- warnings for:
  - too few gallery images
  - missing summary bullets
  - missing cancellation summary
  - conflicting overrides
  - multiple defaults

---

## 5.2 Integration testing

Test these real workflows:

1. create tour from wizard → continue in studio → create first option → publish
2. create second option by duplication → change price/time/language only
3. edit blackout dates and capacity for one option only
4. set custom cancellation for one option while others inherit
5. set pickup-only tour with no meeting point
6. set meeting-point-only tour with map
7. create one-option premium/private tour
8. create multilingual guided tour with traveler questions
9. remove hero image and verify publish blocker
10. preview listing/PDP/checkout from same authoring state

---

## 5.3 UAT with administrators

Run task-based UAT with internal admins.

### Suggested tasks
- create a Bosphorus cruise from scratch
- add two option variants:
  - standard sunset cruise
  - premium private sunset cruise
- configure schedule, blackout date, and guest caps
- set pickup or meeting logistics
- add content, highlights, and important info
- preview and publish

### Observe
- time to complete
- number of wrong-field edits
- number of times user asks “where is X?”
- number of contradictions introduced
- publish confidence before launch

---

## 5.4 Validation checklist

A release should not pass unless:

- the admin can explain tour-vs-option ownership in one sentence
- option creation is faster than current flow
- duplicate option handling is clean
- slot management is clearer than current flow
- preview matches storefront expectations
- publish blockers are trusted by admins

---

## 6. Rollout and Monitoring

## 6.1 Phased rollout plan

### Phase 0 — Audit and field inventory
- inventory every existing field
- classify:
  - keep
  - move
  - merge
  - deprecate
  - inherit
- map all current payloads to new normalized model

### Phase 1 — Foundations
- finalize section architecture
- add normalized data adapters
- add publish/readiness engine
- keep old UI functioning during transition

### Phase 2 — Tour editor rebuild
- release new tour tab structure
- move logistics/content/important-info into cleaner groups
- add typed about-activity section

### Phase 3 — Option editor rebuild
- release four-tab option editor
- add inheritance indicators
- add duplicate option and compare behavior
- migrate availability and pricing posture

### Phase 4 — Availability operations
- release option/date/slot management panel
- bulk blackout/capacity actions
- schedule clone tools

### Phase 5 — Preview and QA
- listing/PDP/checkout previews
- blocker engine
- content score
- contradiction detector

### Phase 6 — Cleanup
- remove deprecated sections and old aliases
- remove obsolete fields and transforms
- finalize docs and training

---

## 6.2 Deployment process

- deploy behind feature flags
- enable for internal power users first
- compare old vs new task completion for 1–2 weeks
- migrate write path gradually
- switch preview and publish to normalized model
- retire legacy paths after parity is verified

---

## 6.3 KPIs

Measure success with:

### Admin efficiency
- median time to create a sellable SeaLand trip
- median time to add a second option
- median time to configure schedule and logistics

### Quality
- publish blocker rate before completion
- contradictory field rate
- incomplete option rate
- tours missing hero/gallery/summary bullets
- tours with multiple defaults
- tours with unsellable option schedule

### Reliability
- admin error rate on save/publish
- rollback rate after publish
- support tickets from internal admins

### Commercial quality
- listing completeness score
- option completeness score
- booking-question completion quality
- storefront conversion uplift after content quality improves

---

## 6.4 Post-launch monitoring

After launch, monitor:

- most-visited admin tabs
- most-edited fields
- places where users abandon the workflow
- common blocker combinations
- which field groups still produce confusion
- whether admins are over-creating options instead of add-ons

Use this to drive Phase 2 optimization.

---

## 7. Recommended Final Structure for SeaLand Trips

## Tour-level source of truth
- identity
- taxonomy
- main media
- base logistics
- about-activity defaults
- description/highlights/includes/excludes
- itinerary
- important info
- SEO & merchandising

## Option-level source of truth
- sellable variant identity
- summary bullets
- pricing
- passenger tiers
- schedule and slots
- guest questions
- add-ons
- custom policy only when needed
- logistics override only when needed

## Availability-level source of truth
- recurrence
- operating windows
- blackout dates
- capacity
- slot overrides

This is the clean model SeaLand should commit to.

---

## 8. Acceptance Criteria

This project is successful when:

- duplicate and non-functional admin concepts are removed or clearly deprecated
- an admin can add a SeaLand tour and its options without guessing where fields live
- option authoring feels like building sellable variants, not filling disconnected forms
- tour-level and option-level ownership are explicit
- availability management is operationally usable
- preview and publish blockers are trusted
- the new flow is faster and produces cleaner storefront-ready data
- the system remains backward-compatible during migration
- the design is extensible to other activity types later

---

## 9. Immediate Priority Order

### Priority 1
- remove section alias confusion
- define final tour-vs-option ownership
- regroup option editor
- add inheritance indicators

### Priority 2
- rebuild tour tab IA
- create typed “About this activity”
- separate important info from generic content
- move time-slot logic into schedule/operations

### Priority 3
- add duplicate option / compare option / completeness score
- add availability operations panel
- add stronger preview and publish QA

### Priority 4
- clean up deprecated fields
- harden merchandising taxonomy
- optimize authoring speed and analytics

---

## Final Recommendation

SeaLand should **not** keep patching the current “add tours and options” UI incrementally.

The correct implementation path is:

1. **keep the current component foundation**
2. **normalize the data model**
3. **rebuild the admin information architecture around sellable trip authoring**
4. **make tour-vs-option ownership explicit**
5. **treat preview and QA as first-class features**
6. **roll out behind feature flags with a migration adapter**

That is the fastest path to a super-admin panel that is logical, scalable, and genuinely user-friendly for SeaLand trip operators.

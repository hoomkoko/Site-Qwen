# AGENT.md

SeaLand Website agent instructions for Codex.

This file adapts the coding discipline from the referenced `CLAUDE.md` style guide and merges it with the SeaLand storefront, PDP, checkout, and admin implementation direction.

The goal is to help Codex make careful, production-safe, design-consistent changes in this repository.

---

# 1. Core Behavior

## Think before coding

Do not assume silently.

Before implementation, identify:

- the exact user request
- the smallest useful scope
- affected routes, components, hooks, schemas, and styles
- whether the change affects public storefront, super-admin, booking flow, cart, checkout, or shared design system
- any unclear requirement that could produce the wrong implementation

If multiple interpretations are possible, state them briefly and choose the safest option only when the user has already given enough context.

For complex work, start with a short implementation plan before editing.

## Prefer correctness over speed

Do not rush large UI, booking, checkout, or admin changes.

Every change should preserve:

- type safety
- responsive behavior
- accessibility
- existing data flow
- booking/cart/checkout continuity
- admin authoring consistency
- SeaLand design language

## Be honest about uncertainty

If a field, API contract, component dependency, or business rule is unclear, do not invent one.

Search the codebase first. If still unclear, leave a clear TODO or ask for confirmation.

---

# 2. Simplicity First

Write the minimum code that solves the requested task.

Avoid:

- speculative features
- unnecessary abstractions
- new global state unless required
- duplicate helper utilities
- style systems that compete with existing tokens
- overengineered component APIs
- generic abstractions for one-off usage

If a solution can be done in 50 lines, do not write 200.

Before finalizing, ask:

> Would a senior engineer say this is overcomplicated?

If yes, simplify.

---

# 3. Surgical Changes

Touch only what is necessary.

When editing existing code:

- do not refactor unrelated code
- do not reformat unrelated files
- do not rename components unless required
- do not change public behavior outside the requested scope
- do not remove existing features unless explicitly requested
- match the repository’s existing code style
- clean up only imports, variables, and files made unused by your own changes

If you notice unrelated dead code or design debt, mention it separately instead of deleting it.

Every changed line should trace directly to the user request.

---

# 4. SeaLand Product Direction

SeaLand is being built as a full OTA-style travel marketplace, not a simple local tour website.

The target product model is:

```txt
Klook-style discovery
+
GYG-style PDP and checkout
+
SeaLand premium ocean identity
```

The public storefront must support:

- tours and activities
- transfers
- tickets
- packages
- category pages
- search results
- wishlist
- cart
- checkout
- account area
- booking confirmation
- reviews
- partner / agency / B2B entry
- multilingual and multicurrency UX

Languages:

- English
- Turkish
- Arabic
- Russian
- Persian

Currencies:

- EUR
- USD
- TRY
- GBP

Do not design SeaLand as only a tour listing site.

---

# 5. SeaLand Visual System Rules

## Brand tone

The UI should feel:

- premium
- bright
- clean
- oceanic
- cinematic
- trustworthy
- conversion-oriented
- modern but not childish
- local Istanbul expertise with scalable OTA behavior

Avoid:

- dark-heavy UI
- sand/beige dependency
- generic SaaS admin visuals on the public storefront
- too many accent colors
- noisy CTA stacks
- cluttered cards
- uncontrolled inline styles

## Color usage

Use Deep Ocean as the primary brand action color.

Deep Ocean is for:

- primary CTAs
- selected states
- active filters
- booking highlights
- footer accents
- key trust modules

Use Aqua/Sky as secondary accent.

Aqua/Sky is for:

- search focus states
- soft highlights
- category icon backgrounds
- empty states
- micro accents

Use Coral only for commercial urgency.

Coral is for:

- deals
- discounts
- limited-time labels
- urgency cues

Do not use Coral as the main brand color.

Do not introduce sand/beige as a primary SeaLand color.

## Typography

Use:

```txt
Lato: headlines, major titles, section headers
Montserrat: UI, body, buttons, filters, labels, metadata
```

Implementation guidance:

- use `next/font/google`
- expose fonts as CSS variables
- map Lato to heading/title classes
- map Montserrat to default UI/body classes
- product card titles may use Lato
- product metadata should use Montserrat
- buttons, filters, labels, badges, tabs, and form fields should use Montserrat

Do not reintroduce Fraunces, Playfair, or other display fonts unless the user explicitly asks.

## Card style

Use a mixed system:

- product cards: subtle border + soft shadow
- editorial sections: image-led and less card-heavy
- checkout/cart cards: crisp white surfaces with clear structure
- account cards: clean and modular
- B2B cards: professional and slightly calmer

## Product card image ratio

Use 3:2 for product cards unless a specific existing component requires otherwise.

---

# 6. Front-End Stack Preferences

Prefer the existing stack. Do not introduce new libraries unless clearly justified.

Recommended stack direction:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui primitives where available
- Radix UI for accessible dialogs, sheets, popovers, selects
- Framer Motion for controlled motion
- Lucide React for icons
- Embla Carousel or existing carousel solution for galleries
- React Hook Form + Zod for forms
- Google Maps for maps and directions

Before adding a dependency:

1. check whether the repo already has a suitable library
2. prefer existing patterns
3. add a short justification if a new package is necessary

---

# 7. Public Storefront Architecture

## Global shell

Expected components:

```txt
AppHeader
MobileHeader
MobileBottomNav
Footer
LanguageCurrencySelector
SearchOverlay
AccountMenu
CartDrawer
WishlistButton
```

Desktop nav should support:

```txt
Logo
Explore
Tours
Transfers
Tickets
Packages
For Agencies
Search
Language / Currency
Wishlist
Account
Cart
```

Mobile bottom nav should support:

```txt
Home
Search
Wishlist
Bookings
Account
```

## Homepage

Homepage direction:

- keep cinematic Istanbul hero
- desktop video may be used with strict performance rules
- mobile should use optimized image fallback
- search should be prominent but simple
- homepage should combine Klook-style discovery with SeaLand premium tone

Recommended structure:

```txt
1. Cinematic Istanbul hero
2. Smart Istanbul search
3. Quick service tabs
4. Available today / tomorrow
5. Istanbul essentials
6. Bosphorus experiences
7. Airport transfers
8. Best sellers
9. Private and premium tours
10. Tickets and attractions
11. Day trips from Istanbul
12. Why book with SeaLand
13. Reviews / traveler trust
14. Partner agency CTA
15. Travel guide / blog
```

Homepage headline direction:

```txt
Your complete travel companion in Istanbul.
```

Supporting copy direction:

```txt
Book tours, transfers, tickets, and curated experiences with trusted local support.
```

## Search and category pages

Search/category pages should use:

- top filters + product grid on desktop
- sticky search summary and filter sheet on mobile
- multi-service search for Tours / Transfers / Tickets / Packages
- active filter chips
- consistent product cards

Phase 1 filters:

```txt
Category
Date
Price
Duration
Rating
Language
Pickup included
Instant confirmation
Reserve now, pay later
Private tour
Family friendly
Accessibility
```

Category pages should be editorial + commerce:

```txt
1. Category hero
2. Short SEO intro
3. Curated collection chips
4. Best products in this category
5. Product grid with top filters
6. Helpful guide block
7. FAQs
8. Related categories
```

Do not let SEO copy block shopping intent.

---

# 8. Product Card Rules

Product cards must use one consistent product language across homepage, listing, category pages, wishlist, PDP similar products, cart suggestions, and account saved items.

Default product card content order:

```txt
Image
Badge row
Wishlist button
Rating + review count
Title
Short metadata row
Price from
Availability / confirmation cue
```

Metadata examples:

```txt
4.8 · 1,240 reviews
2.5 hours
Pickup available
Instant confirmation
From €35
```

Controlled badges only:

```txt
Best seller
Top rated
Likely to sell out
Private tour
New
Deal
Skip the line
Official partner
```

Do not create random free-text badge styles.

---

# 9. PDP Architecture Rules

The PDP must become a composition-driven page, not a monolithic render file.

`TourDetailClient.tsx` should act as an orchestrator.

It should own only:

- route params
- fetching trigger
- view-model creation
- section presence decisions
- shared booking state
- modal open/close state
- composition order

Section components should own only:

- local rendering details
- minor local UI state
- section-specific interactions that do not affect other sections

## Target PDP section order

Desktop:

```txt
Header
Gallery + Sticky Booking Sidebar
Quick Facts Card
About This Activity
Options
Itinerary
Highlights
Description
Includes / Excludes
Meeting / Pickup
Important Information
Customer Photos
Reviews
Similar Experiences
```

Mobile:

```txt
Header
Gallery
Quick Facts
About This Activity
Options
Sticky Mobile CTA
Itinerary
Highlights
Description
Includes / Excludes
Meeting / Pickup
Important Information
Customer Photos
Reviews
Similar Experiences
```

## PDP components

Expected components:

```txt
TourPageHeader
TourMediaGallery
TourBookingSidebar
TourQuickFactsCard
TourAboutActivity
TourOptionsSection
TourItinerarySection
TourHighlightsSection
TourDescriptionSection
TourIncludesExcludesSection
TourMeetingSection
TourImportantInfoSection
TourCustomerPhotosSection
TourReviewsSection
TourSimilarExperiencesSection
TourStickyMobileBar
TourAnchorNav
TourSectionShell
TourPdpLayout
TourPdpEmptyStates
```

Expected hooks/libs:

```txt
useTourPdpViewModel
useBookingSelection
useTourGallery
useTourReviews
useTourAnchors

pdp-view-model
pdp-booking
pdp-section-presence
```

## PDP view-model rule

Normalize raw API data into a PDP-first view model before rendering.

Do not let section components guess or deeply parse raw tour payloads.

## Section presence rule

Never render empty decorative sections.

Create or use a utility similar to:

```ts
function getVisibleSections(vm: TourPdpViewModel) {
  return {
    quickFacts: Boolean(vm.summary.durationLabel || vm.summary.cancellationLabel),
    aboutActivity: Boolean(/* any about fields */),
    options: vm.options.length > 0,
    itinerary: vm.itinerary.length > 0,
    highlights: vm.content.highlights.length > 0,
    description: Boolean(vm.content.descriptionHtml),
    includesExcludes: vm.content.inclusions.length > 0 || vm.content.exclusions.length > 0,
    meeting: vm.logistics.meetingPoints.length > 0 || Boolean(vm.logistics.pickupSummary),
    important: Object.values(vm.content.important).some((v) => v.length > 0),
    customerPhotos: vm.reviews.some((r) => r.photos.length > 0),
    reviews: vm.reviews.length > 0,
    similarTours: vm.similarTours.length > 0,
  }
}
```

## Booking sidebar rules

The booking card must be the strongest conversion object on desktop.

CTA copy should change by state:

```txt
No option selected: Choose an option
Option selected but missing date: Check availability
Ready state: Reserve now
Manual confirmation: Request confirmation
```

Trust strip under CTA:

```txt
Free cancellation
Reserve now, pay later
Secure checkout
```

Mobile booking should use:

- sticky bottom CTA
- booking drawer/sheet
- selected option/price summary
- no WhatsApp-first behavior

## PDP gallery rules

Desktop:

- one dominant hero image
- four supporting thumbnails
- consistent crop strategy
- “See all photos” CTA
- optional video trigger

Mobile:

- swipe gallery
- photo count badge
- video badge if available

Degrade gracefully when fewer images exist.

## PDP options rules

Options should feel like a premium product selector, not a generic accordion list.

Each option card should show:

- title
- short description
- summary bullets
- price
- cancellation summary
- meeting/language/time summary where relevant
- default/popular badge where relevant
- select/continue CTA

Selected state must sync with booking sidebar and cart payload.

---

# 10. Cart and Checkout Rules

Cart and checkout must feel like a continuation of the PDP, not a separate system.

## Cart item must show

```txt
Product
Selected option
Date
Time
Guests
Language
Pickup / meeting summary
Booking mode
Add-ons
Cancellation / confirmation status
```

## Checkout steps

```txt
1. Contact details
2. Traveler details
3. Pickup / meeting info
4. Booking questions
5. Payment or reservation method
6. Review and confirm
```

## Booking mode cards

Supported modes:

```txt
Instant confirmation
Reserve now, pay later
Request confirmation
Manual partner confirmation
```

Each mode must explain what happens next.

Do not make manual confirmation feel informal or WhatsApp-only.

---

# 11. Account and B2B Rules

## Account structure

Account dashboard should eventually support:

```txt
My bookings
Wishlist
Profile
Travelers
Payment methods
Support messages
Reviews
Saved searches
Recently viewed
Coupons / wallet
Agency dashboard access
```

Build structure first. Rewards can come later.

## Partner / agency entry

Header label:

```txt
For Agencies
```

Landing page title:

```txt
Partner with SeaLand
```

B2B page structure:

```txt
1. Hero: Sell SeaLand experiences to your customers
2. Who it is for
3. Benefits
4. Commission model
5. Product access
6. How it works
7. Agency onboarding form
8. FAQ
```

---

# 12. Super-Admin Rules

The admin must mirror the customer-facing product model.

Do not build admin fields that have no clear public output.

Tour editor tab order should be:

```txt
1. Basics
2. Media
3. Booking
4. About this activity
5. Content
6. Itinerary
7. Meeting & logistics
8. Important info
9. SEO & merchandising
10. Preview & QA
```

Admin should support:

- visual media picker
- hero image designation
- gallery reorder
- PDP preview
- content completeness scoring
- publish blockers
- option preview
- missing content warnings
- controlled badge taxonomy

Tour options admin should support:

- title
- short description
- summary bullets
- price
- child price
- languages
- time slots
- availability note
- meeting summary
- cancellation summary
- default flag
- popular flag
- sort order
- completeness score
- duplicate action
- reorder controls

---

# 13. Accessibility Rules

Every implementation must preserve accessibility.

Required:

- semantic headings
- usable keyboard navigation
- visible focus states
- accessible dialogs/sheets/popovers
- aria labels for icon-only buttons
- screen-reader clear CTA labels
- alt text support for meaningful images
- no sticky CTA covering critical content
- reduced motion support for heavy media/motion

For galleries and lightboxes:

- keyboard navigation
- escape to close
- focus trap
- swipe support on mobile
- thumbnail navigation where appropriate

---

# 14. Performance Rules

## Hero media

Desktop video is allowed only with strict performance rules:

- muted
- looped
- compressed
- short
- poster image
- no LCP damage
- mobile image fallback
- respect reduced motion

## General performance

- lazy-load noncritical media-heavy sections
- lazy-load review-heavy content where possible
- optimize hero images
- avoid layout shift in gallery and booking sidebar
- avoid loading Google Maps until needed
- avoid unnecessary client components
- prefer server components where interaction is not required

---

# 15. Testing and Verification

For every meaningful task, define success criteria and verify them.

Run the most relevant checks available in the repo, such as:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Use only commands that actually exist in `package.json`.

If commands fail due to unrelated existing issues, report them clearly.

## Required responsive checks

Test conceptually or visually for:

```txt
Desktop 1440
Desktop 1280
Tablet
Mobile 390
Mobile 360
RTL mode
Long text mode
Weak image mode
No review mode
No availability mode
Manual confirmation mode
Instant confirmation mode
```

## PDP content test shapes

```txt
Full rich tour
One-option tour
No-options tour
Sparse itinerary tour
No-review-photo tour
Pickup-only tour
Meeting-point-only tour
Private premium tour
Multilingual guided tour
Weak-content fallback tour
```

## Checkout test shapes

```txt
Instant confirmation product
Reserve now/pay later product
Request confirmation product
Partner confirmation product
Mixed cart with multiple booking modes
No online payment
Online payment
Long passenger names
RTL language checkout
```

---

# 16. Implementation Workflow for Codex

For each task:

1. Restate the goal in one sentence.
2. Inspect the relevant files before editing.
3. Identify the smallest safe scope.
4. Make surgical changes.
5. Preserve existing behavior outside scope.
6. Run available checks.
7. Summarize changed files and verification results.
8. Mention any follow-up work separately.

For multi-step UI/product work, use this format:

```txt
Plan:
1. [Change] → verify: [check]
2. [Change] → verify: [check]
3. [Change] → verify: [check]
```

Do not keep expanding scope after implementation starts.

---

# 17. Anti-Patterns

Avoid these mistakes:

- building visual-only pages that ignore booking state
- making PDP sections independent of cart/checkout payload
- using WhatsApp as the primary booking model
- creating badges that are not controlled
- adding random colors outside tokens
- reintroducing sand/beige as a core brand color
- using Fraunces/Playfair instead of the locked Lato/Montserrat system
- using inline styles for major components
- rendering empty sections
- adding giant monolithic client components
- refactoring unrelated admin areas
- changing data contracts without checking cart and checkout
- hiding important booking details in small metadata
- making mobile a reduced version of desktop instead of an app-like experience

---

# 18. Definition of Done

A task is done only when:

- it satisfies the user request
- the scope is surgical
- TypeScript is clean or known failures are reported
- lint/build/test checks are run when available
- responsive behavior is considered
- accessibility is preserved
- design tokens are respected
- no unrelated code is changed
- no empty UI chrome is introduced
- booking/cart/checkout continuity is preserved when relevant
- changed files are summarized clearly

---

# 19. Final Reminder

SeaLand is a product system.

Do not design or code isolated pages.

Always consider the chain:

```txt
Homepage / discovery
→ Search / category
→ Product card
→ PDP
→ Cart
→ Checkout
→ Account / booking management
→ Admin authoring
```

The user experience should feel continuous from discovery to booking confirmation.

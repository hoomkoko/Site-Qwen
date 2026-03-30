# SeaLand Trip OTA Redesign File-by-File Implementation Map

## Purpose
This document translates the OTA redesign plan into a codebase-specific implementation map. It shows where the redesign work should happen in the current repository, how files relate to each other, and what each area should own during implementation.

Use this alongside [OTA_REDESIGN_EXECUTION_PLAN.md](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/OTA_REDESIGN_EXECUTION_PLAN.md).

## How To Use This Document
- Start with the phase you are implementing.
- Use the “primary files” list to find the main surfaces to edit.
- Use the “supporting files” list to identify dependencies.
- Use the “change intent” notes to keep the scope focused.
- Treat “new files to add” as suggestions, not hard requirements.

---

## 1. Global Architecture Map

## App entry and layout
### Primary files
- [layout.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/layout.tsx)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/page.tsx)
- [Providers.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/Providers.tsx)
- [Navbar.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/layout/Navbar.tsx)
- [Footer.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/layout/Footer.tsx)

### Change intent
- standardize global navigation behavior
- align header/footer with new OTA IA
- support improved discovery entry points
- preserve brand while increasing utility

### Likely redesign impacts
- nav taxonomy
- search trigger placement
- account / wishlist / cart prominence
- mobile nav restructuring

---

## 2. Shared Foundations

## Shared client state
### Primary files
- [AuthContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/AuthContext.tsx)
- [CartContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CartContext.tsx)
- [CurrencyContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CurrencyContext.tsx)
- [I18nContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/I18nContext.tsx)

### Change intent
- support richer listing/PDP/cart interactions
- expose compare/recently-viewed/personalization state later
- support stronger mobile UX consistency

### Potential additions
- `RecentlyViewedContext.tsx`
- `DiscoveryPreferencesContext.tsx`
- compare state kept either in URL or a lightweight context

## Shared API and validation layer
### Primary files
- [api-client.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-client.ts)
- [api-utils.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-utils.ts)
- [validations.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/validations.ts)
- [pricing.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/pricing.ts)
- [checkout.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout.ts)
- [checkout-server.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout-server.ts)
- [checkout-schemas.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout-schemas.ts)
- [reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/reviews.ts)
- [review-media.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/review-media.ts)

### Change intent
- keep frontend redesign fed by canonical API contracts
- avoid page-specific data shaping inside large UI files
- centralize business rules for pricing, trust, and booking logic

### Strong recommendation
Add lightweight DTO files if the redesign grows:
- `src/lib/discovery.ts`
- `src/lib/tours-dto.ts`
- `src/lib/profile-dto.ts`

## Observability foundation
### Primary files
- [logger.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/logger.ts)
- [api-utils.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-utils.ts)

### Change intent
- preserve request tracing while redesign work lands
- add event tracking hooks for new funnels

---

## 3. Phase 1 File Map: Homepage and Discovery Foundation

## Homepage shell and sections
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/page.tsx)
- [HomePageShell.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/HomePageShell.tsx)
- [homepage-data.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/homepage-data.ts)
- [types.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/types.ts)
- [homeUtils.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/homeUtils.ts)
- [useHomepageData.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/hooks/useHomepageData.ts)
- [useHomepageSearch.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/hooks/useHomepageSearch.ts)

### Supporting section files
- [HeroDiscoverySection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/HeroDiscoverySection.tsx)
- [HeroSearchCard.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/HeroSearchCard.tsx)
- [QuickIntentChips.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/QuickIntentChips.tsx)
- [BestSellersSection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/BestSellersSection.tsx)
- [DestinationsRail.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/DestinationsRail.tsx)
- [CategoryShelf.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/CategoryShelf.tsx)
- [SocialProofSection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/SocialProofSection.tsx)
- [FeaturedReviewsRail.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/FeaturedReviewsRail.tsx)
- [TravelGuidesSection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/TravelGuidesSection.tsx)
- [FaqSupportSection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/FaqSupportSection.tsx)
- [WhyBookSeaLand.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/WhyBookSeaLand.tsx)

### Change intent
- re-order homepage around search, trust, and best-seller discovery
- tighten information density in card-based shelves
- unify social proof and guarantees into one high-trust zone
- strengthen editorial guidance for undecided users

### New files to consider
- `src/app/home/components/TrustGuaranteeBand.tsx`
- `src/app/home/components/CuratedCollectionsSection.tsx`
- `src/app/home/components/DiscoverySearchPanel.tsx`

### Backend/data dependencies
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/reviews/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/locations/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/categories/route.ts)

---

## 4. Phase 2 File Map: Tours Listing, Filters, and Comparison

## Listing page and search state
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/page.tsx)
- [ToursPageClient.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/ToursPageClient.tsx)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts)
- [api-client.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-client.ts)
- [validations.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/validations.ts)

### Change intent
- deepen filter set
- enrich cards
- add compare and quick-view patterns
- keep listing query state URL-driven

### New files to consider
- `src/app/tours/components/TourCardRich.tsx`
- `src/app/tours/components/TourFilterSheetMobile.tsx`
- `src/app/tours/components/TourCompareDrawer.tsx`
- `src/app/tours/components/TourQuickView.tsx`
- `src/app/tours/components/TourBadgeCluster.tsx`

### Backend support likely needed
- extend [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts) with:
  - richer filter support
  - new sort options
  - badge metadata
  - shortlist/compare fields

### Shared state impact
- [CartContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CartContext.tsx) for save/book flows
- [AuthContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/AuthContext.tsx) for wishlist/account state

---

## 5. Phase 3 File Map: Tour PDP Conversion Upgrade

## Tour detail page
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/page.tsx)
- [TourDetailClient.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/TourDetailClient.tsx)
- [TourDetailClientShell.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/TourDetailClientShell.tsx)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/[id]/route.ts)

### PDP component files
- [ReviewComponents.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/components/ReviewComponents.tsx)
- `src/app/tours/[id]/components/*` as new modular PDP sections are introduced

### Change intent
- split the oversized client component into clearer islands
- add top facts, trust strip, and better booking hierarchy
- make reviews more structured and visually persuasive
- add related / similar recommendation module

### Strong modularization recommendation
Break `TourDetailClient.tsx` into:
- `TourHeroMedia.tsx`
- `TourBookingPanel.tsx`
- `TourTopFacts.tsx`
- `TourHighlights.tsx`
- `TourIncludesExcludes.tsx`
- `TourReviewsSection.tsx`
- `TourRecommendations.tsx`
- `TourSupportAssist.tsx`

### Supporting files
- [reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/reviews.ts)
- [review-media.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/review-media.ts)
- [CartContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CartContext.tsx)
- [CurrencyContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CurrencyContext.tsx)
- [I18nContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/I18nContext.tsx)

### Backend expansion candidates
- enhance [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/[id]/route.ts) with:
  - recommendation payload
  - richer review aggregates
  - traveler-type or badge metadata
  - booking confidence signals

---

## 6. Phase 4 File Map: Cart, Checkout, and Booking Success

## Cart
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/cart/page.tsx)
- [cart.module.css](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/cart/cart.module.css)
- [CartContext.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/context/CartContext.tsx)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/cart/route.ts)

### Change intent
- simplify cart review and editing
- surface trust and urgency
- reduce ambiguity before checkout

## Checkout
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/checkout/page.tsx)
- [checkout.module.css](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/checkout/checkout.module.css)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/checkout/success/page.tsx)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/checkout/failure/page.tsx)

### Backend/payment files
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/bookings/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/payments/initialize/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/payments/callback/route.ts)
- [pricing.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/pricing.ts)
- [checkout.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout.ts)
- [checkout-server.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout-server.ts)
- [checkout-schemas.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/checkout-schemas.ts)

### Shared UI files
- [CartTimer.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/CartTimer.tsx)
- [ConfirmModal.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/ConfirmModal.tsx)

### Change intent
- introduce clearer stepper/progress framing
- reduce layout density
- keep order summary sticky and legible
- strengthen reassurance around payment and confirmation

### New files to consider
- `src/app/checkout/components/CheckoutProgressStepper.tsx`
- `src/app/checkout/components/CheckoutGuaranteePanel.tsx`
- `src/app/checkout/components/OrderSummaryCard.tsx`

---

## 7. Phase 5 File Map: Profile, Booking Hub, and Loyalty

## Profile shell
### Primary files
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/profile/page.tsx)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/profile/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/profile/reviews/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/bookings/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/bookings/[id]/route.ts)

### Common modal/support files
- [VoucherModal.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/VoucherModal.tsx)
- [ReviewModal.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/ReviewModal.tsx)
- [RescheduleModal.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/RescheduleModal.tsx)
- [BookingTimeline.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/BookingTimeline.tsx)

### Loyalty and notification files
- [loyalty.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/loyalty.ts)
- [notifications.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/notifications.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/loyalty/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/notifications/route.ts)

### Change intent
- prioritize upcoming trips and actionable booking states
- make voucher, review, and support actions obvious
- add stronger repeat-booking and loyalty framing

### New files to consider
- `src/app/profile/components/UpcomingTripsPanel.tsx`
- `src/app/profile/components/BookingHubSummary.tsx`
- `src/app/profile/components/LoyaltySummaryCard.tsx`
- `src/app/profile/components/SupportEntryCard.tsx`

---

## 8. Phase 6 File Map: Reviews and Trust Layer

## API and shared review logic
### Primary files
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/reviews/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/reviews/[id]/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/reviews/[id]/photos/route.ts)
- [reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/reviews.ts)
- [review-media.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/review-media.ts)

### Frontend trust surfaces
- [FeaturedReviewsRail.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/FeaturedReviewsRail.tsx)
- [SocialProofSection.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/SocialProofSection.tsx)
- [ReviewComponents.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/components/ReviewComponents.tsx)
- [ReviewModal.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common/ReviewModal.tsx)
- [homepage-data.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/homepage-data.ts)
- [types.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/types.ts)

### Change intent
- make trust consistent across homepage, listing, PDP, checkout, and profile
- standardize verified review display logic
- enrich reviews with category ratings and traveler context

### New files to consider
- `src/components/common/ReviewCategoryBreakdown.tsx`
- `src/components/common/VerifiedTrustBadge.tsx`

---

## 9. Phase 7 File Map: Personalization and Merchandising

## Discovery and recommendation surfaces
### Primary files
- [homepage-data.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/homepage-data.ts)
- [HomePageShell.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/home/components/HomePageShell.tsx)
- [TourDetailClient.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/TourDetailClient.tsx)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/profile/page.tsx)

### Backend support files
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/[id]/route.ts)
- [external-reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/external-reviews.ts)

### New files to consider
- `src/lib/recommendations.ts`
- `src/lib/merchandising.ts`
- `src/app/home/components/RecentlyViewedSection.tsx`
- `src/app/home/components/RecommendedForYouSection.tsx`
- `src/app/tours/[id]/components/RelatedExperiences.tsx`

### Change intent
- support recently viewed
- support “recommended for you”
- support best-seller / likely-to-sell-out logic
- support curated merchandising rules

---

## 10. Phase 8 File Map: Design System and Shared UI Cleanup

## Likely global surfaces
### Primary files
- [Navbar.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/layout/Navbar.tsx)
- [Footer.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/layout/Footer.tsx)
- [Toast.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/Toast.tsx)
- common components under [common](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/components/common)

### Change intent
- reduce one-off visual patterns
- normalize CTA hierarchy
- normalize badge and trust treatments
- standardize card spacing and shadows

### New files to consider
- `src/components/common/Button.tsx`
- `src/components/common/Badge.tsx`
- `src/components/common/PriceDisplay.tsx`
- `src/components/common/SectionHeader.tsx`
- `src/components/common/TrustPill.tsx`
- `src/components/common/CardShell.tsx`

---

## 11. Backend and Data Contract Hotspots

These files are likely to be repeatedly touched across multiple phases.

### Tours domain
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/[id]/route.ts)

### Booking and checkout domain
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/bookings/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/payments/initialize/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/payments/callback/route.ts)
- [pricing.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/pricing.ts)

### Reviews and trust
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/reviews/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/profile/reviews/route.ts)
- [reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/reviews.ts)

### Observability
- [logger.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/logger.ts)
- [api-utils.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-utils.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/admin/logs/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/admin/observability/route.ts)

---

## 12. Suggested Delivery Order by File Group

## Sprint A
- homepage and discovery shell files
- tours listing page files
- `api/tours` contract

## Sprint B
- PDP module split
- tour detail API enrichment
- review display components

## Sprint C
- cart and checkout UI
- payment / booking API alignment
- success/failure page polish

## Sprint D
- profile hub
- vouchers, review prompts, support entry
- loyalty framing

## Sprint E
- personalization modules
- merchandising logic
- design system cleanup

---

## 13. Practical Editing Guidance

### Files to treat carefully
- [TourDetailClient.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/tours/[id]/TourDetailClient.tsx)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/profile/page.tsx)
- [page.tsx](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/checkout/page.tsx)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/route.ts)
- [route.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/app/api/tours/[id]/route.ts)

These are already large and high-risk. Prefer extracting smaller modules rather than adding more logic inline.

### Files that should become integration anchors
- [api-client.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/api-client.ts)
- [validations.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/validations.ts)
- [pricing.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/pricing.ts)
- [reviews.ts](/C:/Users/DESKTOP-8878/Downloads/New%20folder/Site/sealand-next/src/lib/reviews.ts)

These should stay canonical and boring. UI files should consume them, not re-implement them.

---

## 14. Definition of Done for the File Map

This map is being used correctly if:
- each redesign ticket points to a clear primary file set
- large files shrink rather than grow
- API and UI work stay aligned by contract
- phases can be assigned to different engineers without file ownership confusion


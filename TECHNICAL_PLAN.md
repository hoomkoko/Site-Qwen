# SeaLand Trip — Technical Plan: OTA-Competitive Platform

> **Goal:** Transform SeaLand Trip from a solid mid-market tourism booking platform into a **tier-1 OTA-competitive product** rivaling Klook, GetYourGuide, TripAdvisor, and Viator.
>
> **Current Stack:** Next.js 16 · React 19 · TypeScript · Prisma 7 · PostgreSQL 17 · TailwindCSS · Iyzico Payments · Resend Email · Coolify Deployment
>
> **Current State:** ~95% infrastructure ready, Iyzico sandbox integration in progress, deployed on Coolify (Hostinger VPS, Frankfurt)
>
> **Date:** March 28, 2026

---

## Table of Contents

1. [Executive Summary & Current Assessment](#1-executive-summary--current-assessment)
2. [Architecture & Performance](#2-architecture--performance)
3. [Backend Improvements](#3-backend-improvements)
4. [Frontend Improvements](#4-frontend-improvements)
5. [Payment & Commerce](#5-payment--commerce)
6. [SEO & Discoverability](#6-seo--discoverability)
7. [Security Hardening](#7-security-hardening)
8. [User Experience & Conversion Optimization](#8-user-experience--conversion-optimization)
9. [Mobile & PWA](#9-mobile--pwa)
10. [Analytics, Monitoring & Observability](#10-analytics-monitoring--observability)
11. [Infrastructure & DevOps](#11-infrastructure--devops)
12. [Internationalization & Localization](#12-internationalization--localization)
13. [Content & Marketing Engine](#13-content--marketing-engine)
14. [Competitive Feature Gap Analysis](#14-competitive-feature-gap-analysis)
15. [Implementation Roadmap](#15-implementation-roadmap)

---

## 1. Executive Summary & Current Assessment

### What Exists (Strengths)
- ✅ Full-stack Next.js with App Router, server components, and API routes
- ✅ 47 API endpoints covering auth, tours, bookings, payments, reviews, admin
- ✅ 17 Prisma models with proper relationships and migrations
- ✅ Multi-currency (EUR/USD/TRY/GBP) with live exchange rates
- ✅ Multi-language (EN/TR/DE/FR/ES) with context-based i18n
- ✅ Iyzico payment integration (sandbox, in progress)
- ✅ Email system (Resend) with 7 transactional templates
- ✅ JWT auth with bcrypt, rate limiting, CAPTCHA
- ✅ QR E-Tickets, abandoned cart recovery, promo codes, loyalty points
- ✅ Admin dashboard with 11 management screens
- ✅ Blog with SEO fields, review moderation, audit logging

### What's Missing (Gaps vs OTAs)

| Category | Current Score | OTA Target | Gap |
|----------|:---:|:---:|-----|
| Performance (Core Web Vitals) | 5/10 | 9/10 | Homepage is 100% CSR, no caching strategy |
| SEO | 6/10 | 9/10 | No SSR on key pages, incomplete structured data |
| Security | 6/10 | 9/10 | Iyzico DOM injection risk, no CSRF, session gaps |
| Accessibility (WCAG 2.1 AA) | 4/10 | 8/10 | Missing ARIA, keyboard nav, reduced-motion |
| Mobile UX | 7/10 | 9/10 | Good responsive but no PWA, iOS Safari quirks |
| Conversion Optimization | 5/10 | 9/10 | No A/B testing, no urgency signals, no social proof |
| Scalability | 5/10 | 8/10 | No caching layer, no CDN strategy, N+1 queries |
| Monitoring & Analytics | 2/10 | 8/10 | No GA4, no error tracking, basic file logging |

---

## 2. Architecture & Performance

### 2.1 Rendering Strategy Overhaul

**Problem:** Homepage, tour listing, cart, checkout, profile, and admin are all 100% client-side rendered. This kills SEO, increases TTFB, and degrades Core Web Vitals.

**Plan:**

| Page | Current | Target | Strategy |
|------|---------|--------|----------|
| `/` (Homepage) | CSR | SSR + ISR | Server-fetch featured tours, destinations, reviews. Revalidate every 5 min |
| `/tours` (Listing) | CSR | SSR + ISR | Server-side filtering via searchParams. ISR with 60s revalidation |
| `/tours/[slug]` (Detail) | SSR metadata + CSR body | Full SSR + ISR | Server-fetch tour data, render full page server-side. Revalidate on-demand |
| `/blog` | CSR | SSG + ISR | Generate at build time, revalidate every hour |
| `/blog/[slug]` | CSR | SSG + ISR | `generateStaticParams()` for all published posts |
| `/cart` | CSR | CSR (OK) | Cart is inherently client-side (user-specific) |
| `/checkout` | CSR | CSR (OK) | Payment flow must be client-side |
| `/profile` | CSR | CSR (OK) | User-specific, auth-gated |
| `/admin` | CSR | CSR (OK) | Admin-only, not indexed |

### 2.2 Caching Strategy

```
┌─────────────┐     ┌──────────────┐     ┌────────────┐     ┌──────────┐
│   Browser    │────▶│  CDN/Edge    │────▶│  Next.js   │────▶│ Postgres │
│   Cache      │     │  (Vercel/CF) │     │  ISR Cache │     │          │
└─────────────┘     └──────────────┘     └────────────┘     └──────────┘
```

| Layer | What to Cache | TTL |
|-------|--------------|-----|
| Browser | Static assets (images, fonts, CSS, JS) | 1 year (immutable) |
| CDN | Tour listing pages, blog pages | 60s–5min |
| ISR | Tour detail, homepage sections | 5min–1hr, on-demand revalidation on edit |
| API | Exchange rates, categories, locations | 15min |
| Database | Query result cache (Prisma) | Use `unstable_cache` or Redis |

### 2.3 Database Query Optimization

**Current Issues:**
- Tour listing fetches ALL tours then filters client-side
- No pagination on wishlist, reviews, newsletter subscribers
- No database indexes beyond Prisma defaults

**Actions:**
- [x] Add composite indexes: `Tour(categoryId, status)`, `Tour(locationId, status)`, `Booking(userId, status)`, `Review(tourId, isApproved)`
- [x] Move ALL filtering to Prisma `where` clauses (server-side)
- [x] Implement cursor-based pagination for infinite scroll on tour listing
- [x] Add `select` clauses to avoid fetching unnecessary fields (e.g., tour listing doesn't need full `description`)
- [x] Use Prisma's `relationLoadStrategy: "join"` for related data
- [ ] Consider adding Redis for session storage, rate limiting, and hot data caching

### 2.4 Image & Asset Optimization

**Current:** Uses `next/image` in some places but not consistently. Hero renders all 15 slides in DOM.

**Actions:**
- [ ] Audit ALL `<img>` tags and replace with `next/image`
- [ ] Hero slider: render only 3 slides (prev, current, next) instead of 15
- [ ] Configure `next/image` remote patterns for specific domains only (currently allows all HTTPS)
- [ ] Implement blur placeholder (`blurDataURL`) for tour images
- [ ] Set proper `sizes` attribute on all images (not 100vw default)
- [ ] Use `priority` on above-the-fold images only (hero, first tour card row)
- [ ] Implement responsive image breakpoints: `sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"`
- [ ] Consider self-hosted image CDN or Cloudflare Images for user uploads

---

## 3. Backend Improvements

### 3.1 API Architecture

**Current Issues:**
- No API versioning
- Inconsistent error response format across endpoints
- No request body size limits on some endpoints
- No OpenAPI/Swagger documentation

**Actions:**
- [ ] Standardize ALL API responses to: `{ success: boolean, data?: T, error?: { code: string, message: string }, meta?: { page, limit, total } }`
- [ ] Add request body size validation (e.g., max 1MB for JSON, 10MB for file uploads)
- [ ] Create shared middleware helpers: `withAuth()`, `withAdmin()`, `withValidation(schema)`
- [ ] Add API versioning strategy (header-based: `Accept: application/vnd.sealand.v1+json`)
- [ ] Generate OpenAPI spec for API documentation (use `next-swagger-doc` or manual)

### 3.2 Input Validation & Sanitization

**Current:** Uses custom `validateRequired()`, `isValidEmail()`. No schema validation library.

**Actions:**
- [x] Adopt **Zod** for all API input validation (type-safe, composable schemas)
- [x] Create Zod schemas for every API endpoint's request body
- [x] Validate query parameters (tour listing filters, pagination params)
- [ ] Sanitize all user-generated HTML content server-side (blog posts, review comments)
- [ ] Add `Content-Type` header validation on all POST/PUT endpoints
- [ ] Implement file type validation (magic bytes, not just extension) for uploads

```typescript
// Example: Tour creation schema
const createTourSchema = z.object({
  title: z.string().min(3).max(200),
  price: z.number().positive(),
  description: z.string().min(50).max(10000),
  categoryId: z.string().uuid(),
  locationId: z.string().uuid(),
  capacity: z.number().int().positive().max(500),
  // ... etc
});
```

### 3.3 Booking Engine Improvements

**Current:** Basic booking with capacity check and duplicate prevention.

**Actions:**
- [ ] **Real-time availability system:** Per-date capacity tracking (not just total capacity)
  - Add `TourAvailability` model: `tourId, date, totalSlots, bookedSlots`
  - API: `GET /api/tours/[id]/availability?from=2026-04-01&to=2026-04-30`
- [ ] **Time-slot booking:** Support specific departure times (09:00, 14:00, 19:00)
  - Add `TimeSlot` model: `tourId, time, capacity`
- [ ] **Cart reservation (hold):** When user adds to cart, temporarily reserve the slot
  - Server-side hold with TTL (30 min), released if not purchased
  - Currently cart timer is client-side only — not enforced server-side
- [ ] **Booking modifications:** Allow date change, guest count change (with price recalculation)
- [ ] **Cancellation policy engine:** Configurable per-tour (free cancel 24h before, 50% refund 12h before, no refund after)
- [ ] **Waitlist system:** When tour is full, allow users to join waitlist
- [ ] **Group booking:** Support 10+ guests with special pricing and dedicated contact
- [ ] **Booking reference format:** Keep `SL-XXXXXXXX` but add check digit for validation

### 3.4 Pricing Engine

**Current:** Basic per-person pricing with adult/child/infant. Promo codes with fixed/percentage discounts.

**Actions:**
- [ ] **Dynamic pricing:** Surge pricing for peak dates, early bird discounts, last-minute deals
  - Add `PricingRule` model: `tourId, type (SURGE/EARLY_BIRD/LAST_MINUTE), multiplier, startDate, endDate`
- [ ] **Tiered group discounts:** 5-9 pax → 5% off, 10-19 pax → 10% off, 20+ → 15% off
- [ ] **Bundle/package pricing:** "Book 3 tours, save 15%" 
- [ ] **Seasonal pricing:** Different prices for summer/winter
- [ ] **Currency-specific pricing:** Allow manual EUR/USD/TRY prices (not just conversion)
- [ ] **Price history tracking:** For analytics and "price dropped" notifications
- [ ] **Price match guarantee page:** Compete on trust

### 3.5 Review & Rating System

**Current:** Basic 1-5 rating, admin moderation, one review per user per tour.

**Actions:**
- [ ] **Multi-dimension ratings:** Overall, Value for Money, Guide Quality, Activity, Organization (like TripAdvisor)
- [ ] **Photo reviews:** Allow users to upload images with reviews
- [ ] **Verified purchase badge:** Only show on reviews from users who actually booked
- [ ] **Review helpfulness:** "Was this review helpful?" upvote/downvote
- [ ] **Review response time tracking:** "Business typically responds within 24h"
- [ ] **Review aggregation:** Show rating distribution (5★: 45%, 4★: 30%, etc.)
- [ ] **Auto-request review email:** Send email 24h after tour completion
- [ ] **Review incentive:** Offer loyalty points for writing detailed reviews
- [ ] **Sentiment analysis (future):** Tag reviews as positive/negative/neutral

### 3.6 Search Engine

**Current:** Basic text search with client-side filtering.

**Actions:**
- [ ] **Full-text search with PostgreSQL:** Use `tsvector` + `tsquery` for proper relevance ranking
- [ ] **Search suggestions/autocomplete:** Return tour names, categories, destinations
- [ ] **Fuzzy matching:** Handle typos ("bosporus" → "Bosphorus")
- [ ] **Search filters (server-side):**
  - Category, location, date range, price range, duration, rating, language
  - Group size (solo, couple, family, group)
  - Time of day (morning, afternoon, evening, night)
  - Accessibility features
- [ ] **Search ranking factors:** Popularity (bookings), recency, rating, conversion rate
- [ ] **"Did you mean?"** suggestions for zero-result queries
- [ ] **Recent searches** (per user, stored in localStorage + DB)
- [ ] **Saved searches** with price alert notifications

### 3.7 Notification System

**Current:** 7 email templates via Resend. No push notifications, no in-app notifications.

**Actions:**
- [ ] **In-app notification center:** Bell icon with unread count
  - `Notification` model: `userId, type, title, message, link, read, createdAt`
  - Types: booking_confirmed, booking_reminder, review_reply, price_drop, promo_code, etc.
- [ ] **Push notifications (Web Push API):**
  - Service worker for push subscription
  - Booking reminders (24h before, 2h before)
  - Price drop alerts for wishlisted tours
- [ ] **WhatsApp notifications:** Via Twilio/WhatsApp Business API
  - Booking confirmation
  - Tour reminder with meeting point map
  - Live guide contact
- [ ] **SMS notifications (optional):** For critical booking confirmations
- [ ] **Admin notification dashboard:** Real-time new bookings, reviews, contact messages

### 3.8 Recommendation Engine

**Actions:**
- [ ] **"Similar Tours":** Based on category, location, price range, duration
- [ ] **"Customers Also Booked":** Collaborative filtering from booking history
- [ ] **"Popular in [City]":** Location-based trending tours
- [ ] **"Recommended for You":** Based on user's booking history, wishlist, browsing
- [ ] **"Complete Your Istanbul Experience":** Cross-sell complementary tours
- [ ] **Personalized homepage:** Show different featured tours based on user segment

---

## 4. Frontend Improvements

### 4.1 Component Architecture

**Current Issue:** Monolithic page files (admin: 3000+ lines, checkout: 2000+ lines, homepage: 495 lines of inline JSX). Empty component directories (home/, tours/, blog/, auth/, admin/).

**Actions:**
- [ ] **Break down monolithic pages** into focused components:
  ```
  src/components/
  ├── home/
  │   ├── HeroSlider.tsx
  │   ├── SearchBar.tsx
  │   ├── FeaturedTours.tsx
  │   ├── TopDestinations.tsx
  │   ├── ReviewsCarousel.tsx
  │   ├── WhyBookWithUs.tsx
  │   └── TrustBadges.tsx
  ├── tours/
  │   ├── TourCard.tsx
  │   ├── TourGrid.tsx
  │   ├── FilterBar.tsx
  │   ├── FilterChips.tsx
  │   ├── SortDropdown.tsx
  │   ├── TourGallery.tsx
  │   ├── BookingForm.tsx
  │   ├── TourItinerary.tsx
  │   ├── ReviewSection.tsx
  │   └── RelatedTours.tsx
  ├── checkout/
  │   ├── StepIndicator.tsx
  │   ├── ContactStep.tsx
  │   ├── BookingQAStep.tsx
  │   ├── ReviewPayStep.tsx
  │   ├── PaymentForm.tsx
  │   ├── OrderSummary.tsx
  │   ├── PromoCodeInput.tsx
  │   └── ETicket.tsx
  ├── admin/
  │   ├── StatsCards.tsx
  │   ├── BookingsTable.tsx
  │   ├── ToursTable.tsx
  │   ├── UsersTable.tsx
  │   ├── ReviewsTable.tsx
  │   └── AuditLogTable.tsx
  ```

- [ ] **Extract custom hooks** into `src/hooks/`:
  ```
  src/hooks/
  ├── useDebounce.ts
  ├── useInfiniteScroll.ts
  ├── useMediaQuery.ts
  ├── useLocalStorage.ts
  ├── useClickOutside.ts
  ├── useKeyboardNavigation.ts
  ├── useBookingForm.ts
  ├── useFilteredTours.ts
  ├── usePaymentFlow.ts
  └── useTourAvailability.ts
  ```

### 4.2 Loading & Error States

**Current:** Most API calls have no loading indicators. API failures silently swallowed. No error boundaries.

**Actions:**
- [ ] **Skeleton loaders** for every data-fetching section:
  - Tour card skeletons (shimmer effect)
  - Table row skeletons (admin)
  - Profile section skeletons
- [ ] **Error boundaries** at page and section level:
  ```tsx
  // src/app/error.tsx (exists but needs enhancement)
  // src/app/tours/error.tsx
  // src/app/admin/error.tsx
  ```
- [ ] **Empty states** with helpful CTAs (not just "No results")
- [ ] **Retry mechanisms** for failed API calls
- [ ] **Optimistic updates** for cart add/remove, wishlist toggle, review submit
- [ ] **Loading button states** (spinner + disabled during API calls)

### 4.3 Tour Detail Page (Critical Revenue Page)

This is the most important page for conversions. OTAs obsess over this page.

**Current Gaps vs Klook/GYG:**

| Feature | SeaLand | Klook | GYG | Priority |
|---------|---------|-------|-----|----------|
| High-res image gallery with zoom | ❌ | ✅ | ✅ | P0 |
| Video showcase (YouTube/native) | ✅ | ✅ | ✅ | Done |
| Sticky booking widget (scroll) | ❌ | ✅ | ✅ | P0 |
| Real-time availability calendar | ❌ | ✅ | ✅ | P0 |
| "X people viewing now" | ❌ | ✅ | ✅ | P1 |
| "Booked X times today" | ❌ | ✅ | ❌ | P1 |
| Instant confirmation badge | ❌ | ✅ | ✅ | P1 |
| Free cancellation badge (prominent) | Partial | ✅ | ✅ | P1 |
| What's included / excluded list | ❌ | ✅ | ✅ | P0 |
| Map with meeting point | ❌ | ✅ | ✅ | P0 |
| Guide info with photo | ❌ | ✅ | ✅ | P2 |
| Customer photos in reviews | ❌ | ✅ | ✅ | P2 |
| "Best Price Guarantee" | ❌ | ✅ | ✅ | P1 |
| Breadcrumb navigation | ❌ | ✅ | ✅ | P1 |
| Share button (social/copy link) | ❌ | ✅ | ✅ | P2 |
| "Ask a question" live chat | ❌ | ✅ | ✅ | P2 |
| Related tours section | ✅ | ✅ | ✅ | Done |

**Actions:**
- [ ] Image lightbox gallery with zoom, swipe, keyboard navigation
- [ ] Sticky booking widget that follows scroll (desktop sidebar)
- [ ] Interactive availability calendar showing open/sold-out dates
- [ ] Social proof indicators ("12 people viewing", "Booked 47 times this week")
- [ ] Structured "What's Included / Not Included" section with icons
- [ ] Leaflet map showing meeting point with directions link
- [ ] Breadcrumb: Home → Istanbul Tours → [Category] → [Tour Name]
- [ ] Share to WhatsApp, Facebook, Twitter, copy link
- [ ] FAQ section per tour (Schema.org FAQPage markup)

### 4.4 Tour Listing Page

**Actions:**
- [ ] **Server-side filtering** — move ALL filter logic to API
- [ ] **Infinite scroll** with cursor-based pagination (not "Load More" button)
- [ ] **Map view toggle** — show tours on map (Leaflet) with price markers (like Airbnb)
- [ ] **Quick view modal** — hover/click to see tour preview without leaving listing
- [ ] **Applied filters as URL params** — shareable/bookmarkable filtered views
- [ ] **Filter count badges** — "Sunset Cruises (12)", "Under €50 (8)"
- [ ] **Sort by:** Recommended, Price ↑↓, Rating, Duration, Newest, Most Booked
- [ ] **"Show on map" toggle** for each tour card

### 4.5 Homepage

**Actions:**
- [ ] **SSR the homepage** — critical for SEO and performance
- [ ] **Dynamic hero:** Personalized based on returning user segments
- [ ] **Trust bar:** "10,000+ happy customers", "TURSAB Licensed #9362", "4.8★ on TripAdvisor", "Instant Confirmation"
- [ ] **"Trending Now"** section with real-time booking data
- [ ] **Destination cards** with tour count and starting price
- [ ] **Blog preview** — latest 3 travel articles
- [ ] **Partner badges:** TripAdvisor, Google Reviews, Trustpilot
- [ ] **Newsletter signup** with lead magnet ("Get 10% off your first booking")
- [ ] Remove fake TripAdvisor badge (currently shows mock 4.5 score)

### 4.6 Accessibility (WCAG 2.1 AA Compliance)

**Actions:**
- [ ] **Full ARIA audit** — add `aria-label`, `aria-expanded`, `aria-live` where missing
- [ ] **Keyboard navigation** — all interactive elements reachable via Tab
- [ ] **Focus management** — trap focus in modals, return focus on close
- [ ] **Screen reader testing** — VoiceOver (macOS), NVDA (Windows)
- [ ] **Color contrast** — ensure 4.5:1 minimum ratio for all text
- [ ] **`prefers-reduced-motion`** — disable animations for users who prefer it
- [ ] **`prefers-color-scheme`** — dark mode support (CSS structure already supports it)
- [ ] **Skip navigation link** — "Skip to main content"
- [ ] **Form labels** — all inputs must have associated `<label>`
- [ ] **Error announcements** — form errors announced to screen readers via `aria-live="polite"`

---

## 5. Payment & Commerce

### 5.1 Iyzico Integration Completion (In Progress)

**Known Remaining Tasks (from EEE.md):**
- [ ] CSP headers: Add `iyzipay.com` domains
- [ ] IPv4 sanitization for IP addresses (Iyzico rejects IPv6)
- [ ] Dynamic `identityNumber` handling (currently hardcoded)
- [ ] Callback security for `bookingIds` query params (sign them)
- [ ] Error handling in callback route
- [ ] Server-side promo code validation in payment flow
- [ ] Switch from sandbox to production API

### 5.2 Payment Security

**Critical Issue:** Iyzico checkout form injects HTML/JS via DOM manipulation — XSS risk if API response is compromised.

**Actions:**
- [ ] **Use Iyzico's iframe checkout** (Checkout Form with iframe) instead of direct DOM injection
- [ ] **Sign callback parameters** — HMAC signature on `bookingIds` to prevent tampering
- [ ] **Server-side cart total validation** — recalculate price server-side before initiating payment (never trust client-sent total)
- [ ] **Idempotency keys** — prevent duplicate charge on network retry
- [ ] **Payment amount verification** in callback — compare Iyzico returned amount vs expected amount
- [ ] **PCI DSS awareness** — ensure no card data touches your servers (Iyzico handles this via checkout form)

### 5.3 Multi-Payment Gateway

**Actions (Post-Iyzico stabilization):**
- [ ] **Stripe** — for international customers (EUR, USD, GBP)
- [ ] **PayPal** — high trust for Western tourists
- [ ] **Apple Pay / Google Pay** — currently buttons exist but no backend integration
- [ ] **Bank transfer (EFT/Havale)** — for Turkish B2B bookings
- [ ] **"Pay at Location" (Cash)** — already supported, needs deposit workflow
- [ ] **Split payments** — pay deposit now, remainder at location
- [ ] **Installment plans** — Iyzico supports Turkish card installments (3/6/9/12 ay taksit)

### 5.4 Revenue Features

- [ ] **Gift cards / vouchers:** "Give an Istanbul Experience"
- [ ] **Refund to wallet:** Instead of bank refund, offer credit + bonus (e.g., refund €50 → €55 wallet credit)
- [ ] **Loyalty program tiers:** Bronze (0pts), Silver (500pts), Gold (2000pts), Platinum (5000pts)
  - Silver: 5% discount on all tours
  - Gold: 10% discount + priority booking
  - Platinum: 15% discount + free upgrade + dedicated agent
- [ ] **Referral program:** "Invite a friend, both get €10 off"
- [ ] **Corporate/group inquiry form** — for events, team buildings, weddings

---

## 6. SEO & Discoverability

### 6.1 Technical SEO

**Actions:**
- [ ] **SSR all public pages** (see Section 2.1)
- [ ] **Dynamic sitemap.xml** — include all published tours, blog posts, destinations with `lastmod` and `priority`
- [ ] **robots.txt** — block admin, profile, checkout, API paths ✅ (already done)
- [ ] **Canonical URLs** — add `alternates.canonical` on every page
- [ ] **Hreflang tags** — for multi-language pages (en, tr, de, fr, es)
- [ ] **Core Web Vitals targets:**
  - LCP < 2.5s (hero image with `priority`, server-rendered content)
  - INP < 200ms (defer heavy JS, use `useTransition` for non-urgent updates)
  - CLS < 0.1 (`next/font` already helps, ensure image dimensions are set)

### 6.2 Structured Data (Schema.org)

| Page | Schema Type | Status |
|------|-------------|--------|
| Root Layout | `TravelAgency` | ✅ Done |
| Tour Detail | `TouristTrip` + `AggregateRating` | ✅ Partial |
| Tour Detail | `Product` + `Offer` (for Google Merchant) | ❌ Missing |
| Blog Post | `BlogPosting` + `Article` | ❌ Missing |
| FAQ Page | `FAQPage` | ❌ Missing |
| Tour Listing | `ItemList` + `ListItem` | ❌ Missing |
| Breadcrumbs | `BreadcrumbList` | ❌ Missing |
| Reviews | `Review` with `author` | ❌ Missing |
| Homepage | `WebSite` with `SearchAction` (sitelinks searchbox) | ❌ Missing |

### 6.3 Content SEO

- [ ] **Unique meta title + description** for every page (not template-only)
- [ ] **Blog content strategy:** 2-4 posts/month targeting long-tail keywords
  - "Best Bosphorus dinner cruise 2026"
  - "Istanbul yacht tour vs. ferry: which is better?"
  - "Top 10 things to do in Istanbul at night"
- [ ] **Tour description optimization:** Include city name, activity type, duration in first 160 chars
- [ ] **Internal linking:** Blog posts → relevant tours, tours → related blog posts
- [ ] **Image alt text:** Descriptive, keyword-rich alt attributes on all images

### 6.4 Local SEO

- [ ] **Google Business Profile** — create and optimize
- [ ] **NAP consistency** (Name, Address, Phone) across all pages
- [ ] **Google Reviews integration** — display Google rating alongside internal reviews
- [ ] **TripAdvisor widget** — real reviews, not mock data (replace current fake badge)
- [ ] **Local schema** with geo coordinates (41.0082°N, 28.9784°E)

---

## 7. Security Hardening

### 7.1 Priority Security Fixes

| Issue | Severity | Action |
|-------|----------|--------|
| Iyzico DOM injection (XSS risk) | 🔴 Critical | Switch to iframe checkout |
| No CSRF protection | 🔴 Critical | Add CSRF tokens to all mutation endpoints |
| Cart timer client-only (no server hold) | 🟠 High | Implement server-side reservation with TTL |
| Admin can promote any user to admin | 🟠 High | Add super-admin role or restrict role changes |
| No request body size limits | 🟠 High | Add `bodyParser.sizeLimit` in next.config.ts |
| File upload accepts any content | 🟠 High | Validate file magic bytes, not just extension |
| Session doesn't re-verify on sensitive ops | 🟡 Medium | Re-check JWT before payment, profile changes |
| No account lockout notification | 🟡 Medium | Email user when account is locked after failed attempts |

### 7.2 Security Headers Enhancement

```typescript
// next.config.ts — add/enhance security headers
const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-XSS-Protection', value: '0' }, // Disabled in favor of CSP
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self), payment=(self)' },
  { key: 'Content-Security-Policy', value: buildCSP() }, // Dynamic CSP with Iyzico domains
];
```

### 7.3 Additional Security Measures

- [ ] **Rate limiting upgrade:** Move from in-memory to Redis-backed (survives restarts, shared across instances)
- [ ] **API key for public endpoints** — prevent abuse of tour listing, search endpoints
- [ ] **Honeypot fields** on contact/register forms (catch bots without CAPTCHA friction)
- [ ] **Account email change verification** — require email confirmation before changing email
- [ ] **Login notifications** — "New login from [Device] in [Location]"
- [ ] **Two-factor auth (TOTP)** for admin accounts
- [ ] **Dependency audit** — `npm audit` in CI/CD pipeline
- [ ] **Secrets rotation plan** — JWT_SECRET, API keys rotation schedule

---

## 8. User Experience & Conversion Optimization

### 8.1 Conversion Rate Optimization (CRO)

**OTAs typically have 2-5% booking conversion. Key tactics:**

- [ ] **Urgency indicators:**
  - "Only 3 spots left!" (real-time from availability API)
  - "12 people viewing this tour right now" (WebSocket or polling)
  - "Last booked 2 hours ago"
- [ ] **Social proof:**
  - "★ 4.8 from 247 reviews" (prominent placement)
  - "Booked 1,200+ times" on popular tours
  - Review photos in carousel
- [ ] **Trust signals:**
  - "Free cancellation up to 24h before"
  - "Instant confirmation"
  - "Best price guarantee"
  - TURSAB license badge
  - SSL badge, secure payment logos
- [ ] **Friction reduction:**
  - Guest checkout (no account required to book)
  - 1-click re-order from booking history
  - Auto-fill from profile on return visit
  - Express checkout for returning customers
- [ ] **Exit-intent popup:** "Before you go — 10% off with code WELCOME10"
- [ ] **A/B testing framework:** Implement feature flags for testing different CTAs, layouts, pricing display

### 8.2 Post-Booking Experience

**This is where OTAs create loyalty. Currently minimal.**

- [ ] **Booking confirmation page:**
  - QR E-Ticket ✅ (already done)
  - Add to Calendar (iCal) ✅ (already done)
  - WhatsApp share ✅ (already done)
  - Meeting point map with directions (Google Maps / Apple Maps link)
  - Weather forecast for tour date
  - "What to bring" checklist
  - Contact your guide directly
- [ ] **Pre-tour email sequence:**
  - T-7 days: "Your Istanbul adventure is coming!"
  - T-24h: Reminder + meeting point + weather
  - T-2h: "Your guide [Name] is ready! Here's their photo"
- [ ] **Post-tour engagement:**
  - T+2h: "How was your experience?" (review request)
  - T+24h: "Share your photos" (UGC collection)
  - T+7d: "Complete your Istanbul trip" (cross-sell)
  - T+30d: "We miss you! 10% off your next booking"
- [ ] **Digital photo album:** Guide uploads tour photos, shared with all participants

### 8.3 User Onboarding

- [ ] **Welcome email sequence** after registration (not just single welcome email)
- [ ] **Profile completion prompt** — "Complete your profile for faster checkout"
- [ ] **Preference quiz** — "What type of traveler are you?" (Adventure, Culture, Luxury, Family)
- [ ] **First booking incentive** — "Get 10% off your first tour"

---

## 9. Mobile & PWA

### 9.1 Progressive Web App

**Actions:**
- [ ] **Service worker** for offline support + caching
- [ ] **Web app manifest** (`manifest.json`) with SeaLand branding
- [ ] **Install prompt** — "Add SeaLand to Home Screen"
- [ ] **Offline page** — show cached tours, saved bookings when offline
- [ ] **Background sync** — queue actions when offline, sync when back online

### 9.2 Mobile-Specific UX

- [ ] **Bottom navigation bar** (mobile) — Home, Search, Cart, Profile
- [ ] **Swipe gestures** — swipe between tour images, swipe to dismiss modals
- [ ] **iOS Safari** — account for safe area insets and dynamic viewport height (`dvh`)
- [ ] **Touch-optimized** — minimum 44px tap targets, adequate spacing
- [ ] **Mobile booking flow** — simplified single-column checkout
- [ ] **Phone number click-to-call** — `tel:` links for WhatsApp/phone
- [ ] **Native-feeling transitions** — use `View Transitions API` for page navigation

---

## 10. Analytics, Monitoring & Observability

### 10.1 Analytics

**Current:** No analytics integration at all.

**Actions:**
- [ ] **Google Analytics 4 (GA4):**
  - Page views, user sessions, bounce rate
  - Event tracking: search, filter, add_to_cart, begin_checkout, purchase
  - Ecommerce tracking: revenue, conversion funnel, cart abandonment rate
  - Custom dimensions: language, currency, user_type (guest/registered)
- [ ] **Google Tag Manager (GTM):** For flexible tag management without code deploys
- [ ] **Enhanced Ecommerce events:**
  - `view_item_list` (tour listing)
  - `select_item` (tour click)
  - `view_item` (tour detail)
  - `add_to_cart`
  - `begin_checkout`
  - `add_payment_info`
  - `purchase`
- [ ] **Facebook Pixel / Meta CAPI:** For retargeting ads
- [ ] **Google Ads conversion tracking:** For paid acquisition ROI
- [ ] **Hotjar / Microsoft Clarity:** Session recordings, heatmaps, click maps

### 10.2 Error Monitoring

- [ ] **Sentry** — JavaScript error tracking, performance monitoring
  - Source maps upload for readable stack traces
  - Error grouping and alerting
  - Release tracking
- [ ] **Uptime monitoring** — Uptime Robot or Better Stack for `/api/health`
- [ ] **Custom error tracking** — log 4xx/5xx API errors to dashboard

### 10.3 Application Performance Monitoring (APM)

- [ ] **Core Web Vitals dashboard** — track LCP, INP, CLS over time
- [ ] **API response time monitoring** — alert if p95 > 500ms
- [ ] **Database query monitoring** — Prisma logging for slow queries (> 100ms)
- [ ] **Alerting** — PagerDuty/Slack alerts for downtime, error spikes, payment failures

### 10.4 Business Intelligence

- [ ] **Admin analytics dashboard** (enhanced beyond current):
  - Revenue by day/week/month with trends
  - Top tours by revenue and bookings
  - Customer acquisition channels
  - Average booking value (ABV) and per-customer value
  - Cart abandonment rate
  - Review score trends
  - Cancellation rate by tour
  - Repeat customer rate

---

## 11. Infrastructure & DevOps

### 11.1 Current Setup

| Component | Current | Issue |
|-----------|---------|-------|
| VPS | Hostinger 2 vCPU, 8GB RAM | OK for now, won't scale |
| Deployment | Coolify (auto-deploy on push) | Good |
| Database | PostgreSQL 17 (Docker) | No backups configured |
| CDN | None | Images served from origin |
| SSL | Not configured (HTTP) | Critical for payment |
| Domain | sslip.io (temporary) | Need sealandtrip.com |
| Monitoring | None | Need uptime + error tracking |
| CI/CD | Coolify basic | No tests, no staging |

### 11.2 Infrastructure Upgrades

- [ ] **Domain + SSL** (immediate, needed for Iyzico production):
  - Purchase/configure `sealandtrip.com`
  - Let's Encrypt via Coolify/Traefik
  - Force HTTPS redirect
  - HSTS preload
- [ ] **CDN:** Cloudflare (free tier) in front of origin
  - Static asset caching
  - Image optimization
  - DDoS protection
  - Edge caching for public pages
- [ ] **Database backups:**
  - Daily automated pg_dump to S3-compatible storage
  - Point-in-time recovery capability
  - Test restore procedure monthly
- [ ] **Staging environment:**
  - Separate Coolify deployment
  - Separate database
  - Deploy PRs automatically for review
- [ ] **CI/CD pipeline:**
  - GitHub Actions: lint → type-check → test → build → deploy
  - Block merge on test failure
  - Automated dependency audit (`npm audit`)
  - Bundle size check (fail if > threshold)

### 11.3 Scaling Preparation

**When traffic exceeds single VPS capacity:**

- [ ] **Horizontal scaling:** Multiple app instances behind load balancer
  - Requires: Redis for sessions/rate-limiting (not in-memory)
  - Requires: Shared filesystem or S3 for uploads
- [ ] **Database scaling:** 
  - Read replicas for listing/search queries
  - Connection pooling (PgBouncer)
- [ ] **File storage migration:**
  - Move from local filesystem to S3-compatible storage (Cloudflare R2 / AWS S3)
  - Serves via CDN, persists across deployments (fixes current volume mount issue)
- [ ] **Consider managed services (future):**
  - Supabase/Neon for PostgreSQL (managed, auto-scaling)
  - Vercel for Next.js hosting (edge functions, ISR, CDN built-in)

---

## 12. Internationalization & Localization

### 12.1 Current State

- Context-based i18n with 500+ strings in 5 languages (EN, TR, DE, FR, ES)
- Currency conversion (EUR, USD, TRY, GBP)
- No URL-based routing for languages
- Review language tracking

### 12.2 Improvements

- [ ] **URL-based i18n routing:** `/en/tours`, `/tr/turlar`, `/de/touren`
  - Better SEO (each language has unique URL)
  - Hreflang tags for each language variant
  - Use Next.js middleware for locale detection
- [ ] **Add Russian (RU):** Significant tourist segment for Istanbul
- [ ] **Add Arabic (AR):** Growing market, RTL layout support needed
- [ ] **Professional translations:** Current translations may be machine-generated; hire native speakers for:
  - Tour descriptions
  - Email templates
  - Legal pages (T&C, privacy)
- [ ] **Localized content, not just translated text:**
  - Different featured tours for different markets
  - Market-specific landing pages (e.g., "Istanbul tours for German tourists")
  - Local payment methods per market
- [ ] **Auto-detect language:** Browser `Accept-Language` header → suggest language change
- [ ] **Date/time localization:** DD/MM/YYYY (EU) vs MM/DD/YYYY (US), 24h vs 12h
- [ ] **Currency auto-detection:** Based on user's country (GeoIP)

---

## 13. Content & Marketing Engine

### 13.1 Blog Enhancement

**Current:** Basic blog with SEO fields.

**Actions:**
- [ ] **Rich content editor:** Upgrade to use Tiptap or EditorJS for better authoring
- [ ] **Content categories & tags:** Travel Tips, Guides, Culture, Food, Nightlife
- [ ] **Author profiles:** Photo, bio, social links
- [ ] **Related posts:** "You might also like..."
- [ ] **Reading time estimate**
- [ ] **Table of contents** (auto-generated from headings)
- [ ] **Social sharing buttons** on every post
- [ ] **Comment system** (Disqus or custom)
- [ ] **Content calendar** in admin

### 13.2 User-Generated Content (UGC)

- [ ] **Photo reviews** — customers upload tour photos with reviews
- [ ] **"Travel Stories"** section — curated customer stories
- [ ] **Instagram feed integration** — show posts tagged #SealandTrip
- [ ] **Video testimonials** — embed customer video reviews

### 13.3 Marketing Features

- [ ] **Newsletter segmentation:** By interest, language, booking history
- [ ] **Automated email flows:**
  - Welcome series (3 emails over 7 days)
  - Abandoned cart (1h, 24h, 72h)
  - Post-booking upsell
  - Win-back (inactive 60+ days)
- [ ] **Referral program page:** Shareable referral links with tracking
- [ ] **Seasonal landing pages:** "Summer 2026 Istanbul Tours", "New Year's Eve Bosphorus Cruise"
- [ ] **Travel agent / B2B portal:** Wholesale pricing, commission tracking

---

## 14. Competitive Feature Gap Analysis

### OTA Features Comparison

| Feature | SeaLand | Klook | GYG | Viator | TA | Priority |
|---------|:---:|:---:|:---:|:---:|:---:|:---:|
| **Core Product** |
| Tour booking | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Real-time availability | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Multi-language | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Multi-currency | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Mobile app | ❌ | ✅ | ✅ | ✅ | ✅ | P2 |
| PWA | ❌ | ❌ | ❌ | ❌ | ❌ | P1 |
| **Booking Experience** |
| Instant confirmation | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Free cancellation | Partial | ✅ | ✅ | ✅ | ✅ | P0 |
| Guest checkout (no signup) | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| QR E-Ticket | ✅ | ✅ | ✅ | ✅ | ❌ | — |
| Add to calendar | ✅ | ✅ | ✅ | ❌ | ❌ | — |
| Multiple payment methods | ⚠️ | ✅ | ✅ | ✅ | ✅ | P1 |
| Installment payments | ❌ | ❌ | ❌ | ❌ | ❌ | P2 |
| **Discovery & Search** |
| Full-text search | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Map-based search | ❌ | ✅ | ✅ | ❌ | ✅ | P1 |
| Date-based search | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Recommendations | ❌ | ✅ | ✅ | ✅ | ✅ | P1 |
| **Reviews & Trust** |
| Multi-dimension ratings | ❌ | ✅ | ✅ | ✅ | ✅ | P1 |
| Photo reviews | ❌ | ✅ | ✅ | ✅ | ✅ | P1 |
| Verified purchase badge | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Review helpfulness vote | ❌ | ✅ | ❌ | ✅ | ✅ | P2 |
| **Engagement** |
| Wishlist | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| Loyalty program | Basic | ✅ | ❌ | ❌ | ❌ | P1 |
| Referral program | ❌ | ✅ | ❌ | ❌ | ❌ | P2 |
| Gift cards | ❌ | ✅ | ✅ | ✅ | ❌ | P2 |
| Live chat | ❌ | ✅ | ✅ | ✅ | ❌ | P1 |
| **Tech Excellence** |
| SSR/SSG | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| CDN | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Error monitoring | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| Analytics | ❌ | ✅ | ✅ | ✅ | ✅ | P0 |
| A/B testing | ❌ | ✅ | ✅ | ✅ | ✅ | P2 |

---

## 15. Implementation Roadmap

### Phase 0 — Foundation (Current → Week 2) 🔴 CRITICAL
*Focus: Get to production-ready state*

| # | Task | Est. | Depends On |
|---|------|------|------------|
| 0.2 | Domain + SSL setup (sealandtrip.com) | — | Domain purchase |
| 0.3 | Fix critical bugs (profile nav, tour detail crash from NOTES-TR) | — | — |
| 0.4 | Configure Coolify volumes for upload persistence | — | — |
| 0.5 | Database backup automation (daily pg_dump) | — | 0.2 |
| 0.6 | Set up Sentry error monitoring | — | 0.2 |
| 0.7 | Set up GA4 + GTM with ecommerce events | — | 0.2 |
| 0.8 | Force HTTPS everywhere + security headers | — | 0.2 |

### Phase 1 — Performance & SEO (Weeks 3-5) 🟠 HIGH
*Focus: Get indexed, get fast*

| # | Task | Est. | Depends On |
|---|------|------|------------|
| 1.1 | SSR homepage with ISR (revalidate 5min) | — | — |
| 1.2 | SSR tour listing with server-side filtering | — | — |
| 1.3 | SSG blog posts with ISR | — | — |
| 1.4 | Move tour filtering to API (server-side) | — | — |
| 1.5 | Add database indexes for common queries | — | — |
| 1.6 | Implement Zod validation on all API endpoints | — | — |
| 1.7 | Optimize images: `next/image` everywhere, blur placeholders | — | — |
| 1.8 | Schema.org structured data (all page types) | — | 1.1 |
| 1.9 | Sitemap.xml with all dynamic pages | — | 1.1 |
| 1.10 | Hreflang tags for multi-language | — | 1.1 |
| 1.11 | Core Web Vitals optimization (LCP < 2.5s, CLS < 0.1) | — | 1.1, 1.7 |

### Phase 2 — Booking Engine & Conversion (Weeks 6-9) 🟡 MEDIUM-HIGH
*Focus: Increase conversion rate*

| # | Task | Est. | Depends On |
|---|------|------|------------|
| 2.1 | Real-time availability system (per-date/time-slot) | — | — |
| 2.2 | Server-side cart reservation (TTL-based holds) | — | 2.1 |
| 2.3 | Guest checkout (no account required) | — | — |
| 2.4 | Sticky booking widget on tour detail | — | — |
| 2.5 | Availability calendar component | — | 2.1 |
| 2.6 | Urgency signals ("3 spots left", "12 viewing now") | — | 2.1 |
| 2.7 | Image lightbox gallery with zoom | — | — |
| 2.8 | Map with meeting point on tour detail | — | — |
| 2.9 | "What's Included/Excluded" structured section | — | — |
| 2.10 | Breadcrumb navigation | — | 1.1 |
| 2.11 | Cancellation policy engine (per-tour) | — | — |
| 2.12 | Full-text search with PostgreSQL tsvector | — | — |

### Phase 3 — Trust & Engagement (Weeks 10-13) 🟢 MEDIUM
*Focus: Build trust, drive repeat bookings*

| # | Task | Est. | Depends On |
|---|------|------|------------|
| 3.1 | Multi-dimension review ratings | — | — |
| 3.2 | Photo reviews | — | — |
| 3.3 | Verified purchase badge on reviews | — | — |
| 3.4 | Post-booking email sequence (reminder, review request, cross-sell) | — | — |
| 3.5 | In-app notification center | — | — |
| 3.6 | Loyalty program tiers (Silver/Gold/Platinum) | — | — |
| 3.7 | Live chat widget (Tawk.to / Crisp / custom) | — | — |
| 3.8 | Google Reviews / TripAdvisor API integration | — | — |
| 3.9 | Accessibility audit + WCAG 2.1 AA compliance | — | — |
| 3.10 | Loading skeletons + error boundaries everywhere | — | — |
| 3.11 | Component architecture refactor (break monoliths) | — | — |

### Phase 4 — Growth & Scale (Weeks 14-18) 🔵 LOWER
*Focus: Marketing, growth tools, scalability*

| # | Task | Est. | Depends On |
|---|------|------|------------|
| 4.1 | Stripe integration (international payments) | — | — |
| 4.2 | Apple Pay / Google Pay integration | — | 4.1 |
| 4.3 | PWA with service worker + install prompt | — | — |
| 4.4 | URL-based i18n routing (`/en/`, `/tr/`, `/de/`) | — | — |
| 4.5 | Add Russian (RU) + Arabic (AR) languages | — | 4.4 |
| 4.6 | Recommendation engine ("Similar", "Also Booked") | — | — |
| 4.7 | Map-based tour search (Airbnb-style) | — | — |
| 4.8 | Referral program | — | — |
| 4.9 | Gift cards / vouchers | — | — |
| 4.10 | Blog enhancement (rich editor, categories, comments) | — | — |
| 4.11 | Abandoned cart email automation (1h/24h/72h) | — | — |
| 4.12 | Admin analytics dashboard v2 (revenue charts, funnels) | — | 0.7 |
| 4.13 | Staging environment + CI/CD pipeline | — | — |
| 4.14 | Migrate uploads to S3-compatible storage | — | — |
| 4.15 | Redis for session/cache/rate-limiting | — | — |
| 4.16 | Purchase the `sealandtrip.com` domain name + Coolify SSL | — | — |
| 4.17 | Setting up the Cloudflare CDN dashboard | — | 4.16 |

### Phase 5 — Enterprise (Weeks 19+) ⚪ FUTURE
*Focus: Enterprise-grade features for market leadership*

| # | Task |
|---|------|
| 5.1 | Native mobile app (React Native or Capacitor) |
| 5.2 | AI-powered chatbot for tour recommendations |
| 5.3 | Dynamic pricing engine (demand-based surge/discount) |
| 5.4 | B2B travel agent portal with commission tracking |
| 5.5 | Multi-vendor marketplace (onboard other tour operators) |
| 5.6 | Advanced A/B testing framework |
| 5.7 | WhatsApp Business API integration |
| 5.8 | Video tour previews (360° / VR-ready) |
| 5.9 | Multilingual customer support ticketing system |
| 5.10 | Fraud detection system for payments |
| 5.11 | Iyzico production entegrasyonu (sandbox → production) |

---

## Quick Wins (Can Be Done This Week)

These require minimal effort but deliver visible impact:

1. **Remove fake TripAdvisor badge** from homepage (legal risk + trust damage)
2. **Add `rel="noopener noreferrer"` to external links** (security + SEO)
3. **Add loading spinners** to all buttons that trigger API calls
4. **Add error toast messages** on API failures (instead of silent swallow)
5. **Set `sizes` attribute** on all `next/image` components (LCP improvement)
6. **Add `<meta name="robots" content="noindex">` to admin/profile pages** (SEO hygiene)
7. **Configure CORS properly** — restrict to own domain only
8. **Add `aria-label`** to icon-only buttons (accessibility quick win)
9. **Fix hero slider** — only render 3 slides at a time (performance)
10. **Add canonical URLs** to all pages (SEO duplicate prevention)

---

> **Note:** Time estimates are intentionally omitted. Each task's complexity varies and should be estimated during sprint planning based on current team velocity and familiarity with the codebase. The priority ordering (P0 → P2) and phase grouping reflect recommended sequencing.

---

## 16. Team Work Plan — Two-Person Split

### Team Setup

| | Person A (Eren) | Person B |
|---|---|---|
| **Focus** | Backend, Database, Payments, API, DevOps | Frontend, UI/UX, Components, SEO markup |
| **Schedule** | Part-time / Async | Full-time |
| **Specialty** | Iyzico integration, Prisma, security | Pages, components, styling, accessibility |

### Git Workflow Rules

> **Both push to `main`. Follow these rules strictly to avoid conflicts.**

1. **Never edit the same file at the same time.** Before starting a task, check the ownership table below.
2. **Shared files (conflict hotspots)** — only ONE person touches these at a time. Coordinate via message before editing:

   | Shared File | Default Owner | Notes |
   |------------|:---:|---|
   | `prisma/schema.prisma` | **A** | B must ask A before adding/changing models |
   | `src/middleware.ts` | **A** | Security & rate limiting logic |
   | `src/app/layout.tsx` | **B** | Metadata, fonts, providers wrapping |
   | `src/components/Providers.tsx` | **B** | Context provider ordering |
   | `src/lib/api-client.ts` | **A** | API method signatures |
   | `src/context/CartContext.tsx` | **A** | Cart business logic |
   | `src/context/AuthContext.tsx` | **A** | Auth business logic |
   | `next.config.ts` | **A** | Headers, rewrites, security |
   | `docker-compose.yml` | **A** | Infrastructure only |
   | `package.json` | **Either** | Pull before adding deps; never edit simultaneously |

3. **Always `git pull` before starting work.** Always `git push` when stopping.
4. **Commit frequently** — small, atomic commits. Don't batch a whole day's work.
5. **Commit message format:** `[A] fix: iyzico callback error handling` or `[B] feat: tour detail gallery lightbox`
6. **If a task requires BOTH a backend API change + frontend UI change**, Person A creates the API first, pushes, then Person B pulls and builds the UI.

---

### Phase 0 — Foundation (Current → Week 2)

> Goal: Production-ready state. Both work in parallel — A on backend/infra, B on frontend bugs and quick wins.

| # | Task | Effort | Owner | Files Touched | Blocked By | Done |
|---|------|:---:|:---:|---|---|:---:|
| 0.1 | Domain + SSL setup (sealandtrip.com) | L | **A** | Coolify config, DNS (no code) | Domain purchase | [x] |
| 0.2 | Fix profile menu navigation bug | M | **B** | `src/components/layout/Navbar.tsx`, `src/app/profile/page.tsx` | — | [ ] |
| 0.3 | Fix tour detail page client crash | M | **B** | `src/app/tours/[slug]/page.tsx`, related client component | — | [ ] |
| 0.4 | Configure Coolify volumes (upload persistence) | M | **A** | `docker-compose.yml`, Coolify UI | — | [x] |
| 0.5 | Database backup automation (daily pg_dump) | S | **A** | `scripts/backup-db.sh`, `scripts/BACKUP_SETUP.md` | — | [x] |
| 0.6 | Set up Sentry error monitoring | M | **B** | `src/app/layout.tsx` (Sentry SDK init), `sentry.*.config.ts` | 0.2 | [ ] |
| 0.7 | Set up GA4 + GTM with ecommerce events | M | **B** | `src/app/layout.tsx` (GTM script), new `src/lib/analytics.ts` | 0.2 | [ ] |
| 0.8 | Force HTTPS + security headers | M | **A** | `next.config.ts`, Coolify/Traefik config | — | [x] |
| 0.9 | Remove fake TripAdvisor badge | S | **B** | `src/app/page.tsx` | — | [ ] |
| 0.10 | Add loading spinners to all action buttons | M | **B** | Various page files | — | [ ] |
| 0.11 | Add error handling to api-client + toast layer | M | **A** | `src/lib/api-client.ts`, `src/components/Toast.tsx` | — | [x] |
| 0.12 | Fix hero slider (render only 3 slides) | M | **B** | `src/app/page.tsx` | — | [ ] |
| 0.13 | Add `rel="noopener noreferrer"` to ext. links | S | **B** | `src/components/layout/Footer.tsx`, `Navbar.tsx` | — | [ ] |
| 0.14 | Add `aria-label` to icon-only buttons | S | **B** | Various component files | — | [ ] |

---

### Phase 1 — Performance & SEO (Weeks 3–5)

> Goal: Get indexed by Google, pass Core Web Vitals. **Split: A = API/DB/infra SEO, B = SSR pages + frontend markup.**

| # | Task | Effort | Owner | Files Touched | Blocked By | Done |
|---|------|:---:|:---:|---|---|:---:|
| 1.1 | SSR homepage with ISR (revalidate 5min) | XL | **B** | `src/app/page.tsx` → server component refactor | — | [ ] |
| 1.2 | SSR tour listing with server-side filtering | L | **B** | `src/app/tours/page.tsx` | 1.5 | [ ] |
| 1.3 | SSG blog posts with ISR | M | **B** | `src/app/blog/page.tsx`, `src/app/blog/[slug]/page.tsx` | — | [ ] |
| 1.4 | Move tour filtering to API (server-side) | L | **A** | `src/app/api/tours/route.ts` — add Prisma `where` filters | — | [x] |
| 1.5 | Add database indexes | M | **A** | `prisma/schema.prisma` (@@index directives), migration | — | [x] |
| 1.6 | Implement Zod validation on all API endpoints | XL | **A** | All files in `src/app/api/*/route.ts` | — | [x] |
| 1.7 | `next/image` everywhere + blur placeholders | L | **B** | All page/component files with `<img>` tags | — | [ ] |
| 1.8 | Schema.org structured data (all page types) | L | **B** | `src/app/layout.tsx`, `src/app/tours/[slug]/page.tsx`, blog, FAQ | — | [ ] |
| 1.9 | Dynamic sitemap.xml with all pages | M | **B** | `src/app/sitemap.ts` (queries Prisma for all tours/posts) | — | [ ] |
| 1.10 | Hreflang tags + locale detection middleware | M | **B** | `src/middleware.ts`*, `src/app/layout.tsx` (metadata only) | — | [ ] |
| 1.11 | Canonical URLs on all pages | S | **B** | All `page.tsx` metadata exports | — | [ ] |
| 1.12 | Core Web Vitals optimization | M | **B** | Hero image `priority`, font loading, image `sizes` | 1.8 | [ ] |
| 1.13 | Add cursor-based pagination to tours API | M | **A** | `src/app/api/tours/route.ts`, `src/lib/api-utils.ts` | 1.5 | [x] |
| 1.14 | Prisma query optimization (select, joins) | M | **A** | All API route files | 1.6 | [x] |


**Sync Points:**
- After 1.5 is done → B can start 1.2 (depends on server-side API filters)
- After 1.6 + 1.7 done → both pull, B benefits from faster API responses
- 1.10 (sitemap) and 1.11 (hreflang) are B's — **⚠️ 1.11 touches `middleware.ts` (A's file). Coordinate with A before editing.**

---

### Phase 2 — Booking Engine & Conversion (Weeks 6–9)

> Goal: Increase conversion rate. **A builds the booking/availability engine + payment flows, B builds the UI.**

**⚠️ Sequential dependency chain: A builds API first → pushes → B builds UI on top.**

| # | Task | Effort | Owner | Files Touched | Blocked By | Done |
|---|------|:---:|:---:|---|---|
| 2.1 | `TourAvailability` model + migration | M | **A** | `prisma/schema.prisma`, new migration | — | [x] |
| 2.2 | Availability API: `GET /api/tours/[id]/availability` | M | **A** | New file: `src/app/api/tours/[id]/availability/route.ts` | 2.1 | [x] |
| 2.3 | Server-side cart reservation (TTL holds) | L | **A** | `src/app/api/cart/route.ts`, schema update | 2.1 | [x] |
| 2.4 | Guest checkout (API + frontend flow) | L | **A** | `src/app/api/bookings/route.ts`, `src/app/api/payments/initialize/route.ts`, `src/app/checkout/page.tsx` | — | [x] |
| 2.5 | Cancellation policy engine (per-tour rules) | L | **A** | `prisma/schema.prisma`, `src/app/api/bookings/[id]/route.ts` | — | [x] |
| 2.6 | Full-text search with PostgreSQL `tsvector` | L | **A** | `prisma/schema.prisma`, `src/app/api/tours/route.ts`, new migration | — | [x] |
| 2.7 | Availability calendar component | L | **B** | New: `src/components/tours/AvailabilityCalendar.tsx` | 2.2 | [ ] |
| 2.8 | Sticky booking widget (tour detail sidebar) | M | **B** | `src/app/tours/[slug]/` client component | 2.2 | [ ] |
| 2.9 | Image lightbox gallery with zoom | M | **B** | New: `src/components/tours/TourGallery.tsx` | — | [ ] |
| 2.10 | Urgency signals ("3 spots left", "12 viewing") | M | **B** | Tour detail client component | 2.2 | [ ] |
| 2.11 | Map with meeting point (Leaflet) | M | **B** | New: `src/components/tours/MeetingPointMap.tsx` | — | [ ] |
| 2.12 | "What's Included / Excluded" section | S | **B** | Tour detail page | — | [ ] |
| 2.13 | Breadcrumb navigation component | S | **B** | New: `src/components/common/Breadcrumb.tsx`, update pages | — | [ ] |
| 2.14 | Share button (WhatsApp, FB, copy link) | S | **B** | New: `src/components/common/ShareButton.tsx` | — | [ ] |
| 2.15 | Infinite scroll on tour listing | M | **B** | `src/app/tours/page.tsx` | 1.14 | [ ] |
| 2.16 | Applied filters as URL params (shareable) | M | **B** | `src/app/tours/page.tsx` | 1.2 | [ ] |

**Sync Points:**
- After 2.1 + 2.2 pushed → B can start 2.7, 2.8, 2.10
- A handles 2.4 end-to-end (API + checkout page) — no handoff needed
- 2.9, 2.11, 2.12, 2.13, 2.14 have NO backend dependency — B can do anytime

---

### Phase 3 — Trust & Engagement (Weeks 10–13)

> Goal: Build trust, drive repeat bookings. **A = review/notification backend + security, B = UI + accessibility.**

| # | Task | Effort | Owner | Files Touched | Blocked By | Done |
|---|------|:---:|:---:|---|---|
| 3.1 | Multi-dimension review ratings (schema + API) | M | **A** | `prisma/schema.prisma`, `src/app/api/reviews/route.ts` | — | [ ] |
| 3.2 | Photo upload in reviews (API) | M | **A** | `src/app/api/reviews/route.ts`, `src/app/api/upload/route.ts` | — | [ ] |
| 3.3 | Verified purchase badge logic | S | **A** | `src/app/api/reviews/route.ts` (check booking exists) | — | [ ] |
| 3.4 | `Notification` model + API | M | **A** | `prisma/schema.prisma`, new `src/app/api/notifications/route.ts` | — | [ ] |
| 3.5 | Post-booking email sequence (T-24h, T+2h, T+7d) | L | **A** | `src/lib/email.ts`, cron job or scheduled task | — | [ ] |
| 3.6 | Loyalty program tiers (Silver/Gold/Platinum) | L | **A** | `prisma/schema.prisma`, `src/lib/pricing.ts`, profile API | — | [ ] |
| 3.7 | Multi-dimension review UI | M | **B** | `src/components/common/ReviewModal.tsx`, tour detail review section | 3.1 | [ ] |
| 3.8 | Photo review display + upload UI | M | **B** | Review components | 3.2 | [ ] |
| 3.9 | In-app notification center (bell icon + dropdown) | M | **B** | `src/components/layout/Navbar.tsx`, new notification dropdown | 3.4 | [ ] |
| 3.10 | Loyalty tier display (profile + checkout) | M | **B** | `src/app/profile/page.tsx`, `src/app/checkout/page.tsx` | 3.6 | [ ] |
| 3.11 | Live chat widget integration (Tawk.to / Crisp) | S | **B** | `src/app/layout.tsx` (script tag) | — | [ ] |
| 3.12 | WCAG 2.1 AA accessibility audit + fixes | XL | **B** | All component and page files | — | [ ] |
| 3.13 | Loading skeletons for all data sections | L | **B** | New: `src/components/common/Skeleton.tsx`, all pages | — | [ ] |
| 3.14 | Error boundaries per page section | M | **A** | New `src/app/*/error.tsx` files (no conflict with existing pages) | — | [ ] |
| 3.15 | Component refactor (home, tours, blog) | L | **B** | Extract from page.tsx → `src/components/{home,tours,blog}/` | — | [ ] |
| 3.16 | Component refactor (admin, checkout) | L | **A** | Extract from page.tsx → `src/components/{admin,checkout}/` | — | [ ] |
| 3.17 | Google Reviews / TripAdvisor API integration | M | **A** | New API route + admin config | — | [ ] |
| 3.18 | CSRF token implementation | L | **A** | `src/middleware.ts`, all mutation API routes | — | [ ] |
| 3.19 | Redis setup (rate limiting + sessions) | L | **A** | New `src/lib/redis.ts`, `src/middleware.ts` | — | [ ] |

**Sync Points:**
- After 3.1, 3.2, 3.3 pushed → B starts 3.7, 3.8
- After 3.4 pushed → B starts 3.9
- After 3.6 pushed → B starts 3.10
- B can work on 3.11–3.13, 3.15 independently at any time (no backend dependency)
- 3.15 (B) and 3.16 (A) touch DIFFERENT component directories — no conflict

---

### Phase 4 — Growth & Scale (Weeks 14–18)

> Goal: International payments, PWA, marketing tools, scalability.

| # | Task | Effort | Owner | Files Touched | Blocked By | Done |
|---|------|:---:|:---:|---|---|
| 4.1 | Stripe integration (international payments) | L | **A** | New `src/lib/stripe.ts`, new API routes | — | [ ] |
| 4.2 | Apple Pay / Google Pay backend | M | **A** | Payment API routes | 4.1 | [ ] |
| 4.3 | Migrate uploads to S3-compatible storage | L | **A** | `src/app/api/upload/route.ts`, new `src/lib/storage.ts` | — | [ ] |
| 4.4 | Redis cache layer for hot queries | M | **A** | New `src/lib/cache.ts`, API routes | 3.19 | [ ] |
| 4.5 | Recommendation engine API ("Similar", "Also Booked") | L | **A** | New `src/app/api/tours/[id]/recommendations/route.ts` | — | [ ] |
| 4.6 | Referral program backend | L | **A** | `prisma/schema.prisma`, new API routes | — | [ ] |
| 4.7 | Gift card / voucher system backend | L | **A** | `prisma/schema.prisma`, new API routes | — | [ ] |
| 4.8 | Staging environment + GitHub Actions CI/CD | L | **A** | `.github/workflows/`, Coolify config | — | [ ] |
| 4.9 | PWA: service worker + manifest + install prompt | L | **B** | `public/manifest.json`, new `src/lib/service-worker.ts`, layout | — | [ ] |
| 4.10 | URL-based i18n routing (`/en/`, `/tr/`, `/de/`) | XL | **B** | `src/middleware.ts`*, all page routes, i18n config | — | [ ] |
| 4.11 | Add Russian (RU) + Arabic (AR) translations | L | **B** | `src/lib/i18n.ts`, RTL CSS support | 4.11 | [ ] |
| 4.12 | Map-based tour search (Airbnb-style) | L | **B** | `src/app/tours/page.tsx`, new map component | — | [ ] |
| 4.13 | Recommendation UI ("Similar Tours", "Also Booked") | M | **B** | Tour detail page | 4.6 | [ ] |
| 4.14 | Referral program UI | M | **B** | New page + profile section | 4.7 | [ ] |
| 4.15 | Gift card purchase + redeem UI | M | **B** | New pages | 4.8 | [ ] |
| 4.16 | Blog enhancement (rich editor, categories) | L | **B** | `src/app/admin/add-post/page.tsx`, blog pages | — | [ ] |
| 4.17 | Abandoned cart email automation (1h/24h/72h) | M | **A** | `src/lib/email.ts`, cron/scheduled job | — | [ ] |
| 4.18 | Admin analytics dashboard v2 | L | **B** | `src/app/admin/page.tsx` | — | [ ] |
| 4.19 | Apple Pay / Google Pay UI buttons | S | **B** | `src/app/checkout/page.tsx` | 4.2 | [ ] |
| 4.20 | Purchase the `sealandtrip.com` domain name + Coolify SSL | S | **A** | Coolify dashboard, DNS (no app code) | — | [ ] |
| 4.21 | Setting up the Cloudflare CDN dashboard (görev 1.4) | S | **A** | Cloudflare dashboard, DNS config | 4.21 | [ ] |

**⚠️ Note on 4.11:** i18n routing touches `middleware.ts` (owned by A). Coordinate before starting — A should review the plan and approve the middleware changes.

---

### Phase 5 — Enterprise (Weeks 19+)

| # | Task | Effort | Owner | Notes | Done |
|---|------|:---:|:---:|---|
| 5.1 | Native mobile app (React Native) | XL | **B** | Separate repo | [ ] |
| 5.2 | AI chatbot for tour recommendations | L | **A** | New API + OpenAI integration | [ ] |
| 5.3 | Dynamic pricing engine | L | **A** | Pricing rules model + algorithm | [ ] |
| 5.4 | B2B travel agent portal | XL | **A** (API) + **B** (UI) | New section, low conflict risk | [ ] |
| 5.5 | Multi-vendor marketplace | XL | **A** (API) + **B** (UI) | Major architecture change | [ ] |
| 5.6 | A/B testing framework | M | **A** | Feature flags infra | [ ] |
| 5.7 | WhatsApp Business API | L | **A** | Twilio integration | [ ] |
| 5.8 | Video tour previews (360°) | L | **B** | New player component | [ ] |
| 5.9 | Fraud detection system | L | **A** | Payment analysis logic | [ ] |
| 5.10 | Multi-language support ticketing | L | **A** (API) + **B** (UI) | New feature, separate files | [ ] |
| 5.11 | Iyzico production entegrasyonu (sandbox → production) | XL | **A** | Coolify env vars, domain/SSL, merchant account, `src/app/api/payments/*`, `src/lib/iyzipay.ts` | — | [ ] |
| 5.12 | Installment plans (Iyzico taksit) | M | **A** | Payment initialization route | 5.11 | [ ] |

---

### Task Load Summary Per Phase

> **Effort scale:** S = 1 pt, M = 2 pts, L = 3 pts, XL = 5 pts

| Phase | A Tasks | A Effort | B Tasks | B Effort | Balance | Parallel Work? |
|-------|:-:|:-:|:-:|:-:|:-:|---|
| **Phase 0** | 6 | 15 pts | 9 | 15 pts | ✅ 50/50 | ✅ High — almost no overlap |
| **Phase 1** | 6 | 15 pts | 9 | 23 pts | ⚠️ B-heavy (SEO) | ✅ High after A finishes 1.5 |
| **Phase 2** | 6 | 18 pts | 10 | 18 pts | ✅ 50/50 | ⚠️ B waits on A for availability API (2.1–2.2), then high parallelism |
| **Phase 3** | 10 | 23 pts | 9 | 22 pts | ✅ 51/49 | ⚠️ B waits on A for review/notification APIs, but has 4 independent tasks |
| **Phase 4** | 10 | 26 pts | 10 | 27 pts | ✅ 49/51 | ✅ High — mostly separate systems |
| **Phase 5** | 6 | — | 4 | — | — | ✅ Separate repos/features |

### Conflict Prevention Checklist

Before starting any work session:

```
□ git pull origin main
□ Check the task table — is the file you're about to edit owned by you?
□ If it's a SHARED file — message your teammate first
□ If you need a model change — tell Person A, don't edit schema.prisma yourself
□ Commit early, commit often, push before you stop
□ Use commit prefix: [A] or [B]
```

### Communication Protocol

| Situation | Action |
|-----------|--------|
| Starting a new task | Message: "Starting 2.7 (Availability Calendar)" |
| Pushing a breaking API change | Message: "Pushed 2.2 — new availability API ready. Pull before continuing." |
| Need to edit a shared file | Message: "Need to edit middleware.ts for i18n. OK?" → Wait for confirmation |
| Blocked by missing API | Message: "Blocked on 2.7 — need 2.2 done first. ETA?" |
| Found a bug in other's code | Create a GitHub Issue, don't fix it silently (avoid surprise conflicts) |
| Done for the day | Push all work + message: "Pushed. Last commit: [hash]. Touched: [files]" |

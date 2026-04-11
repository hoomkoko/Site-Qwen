# Sealand-Next — Comprehensive Technical Documentation

> **Project:** `sealand-next`  
> **Version:** 0.1.0  
> **Generated:** 28 March 2026  
> **Last Updated:** 4 April 2026  
> **Repository:** `https://github.com/erencankur/sealand-next` (private)  
> **Status:** Production — deployed on Coolify (VPS)

---

## 1. Executive Summary

**Sealand-Next** is a full-stack tourism booking platform built with **Next.js 16.1.6** (App Router) and **TypeScript 5**. It serves as the digital storefront for **SeaLand Trip**, a TURSAB-licensed tour operator based in Istanbul, Turkey. The platform enables customers to browse tours, make reservations, process payments via Iyzico, and manage their bookings — while administrators have full CRUD control over tours, blog content, galleries, users, and analytics through a built-in admin panel.

The application uses **Prisma 7.5** as its ORM with **PostgreSQL 17** as the database, employs **JWT-based authentication** with HTTP-only cookies, includes **CSRF protection**, and is containerized with **Docker** for deployment on **Coolify** (a self-hosted PaaS on a Frankfurt-based VPS).

Since the initial documentation (March 28), the project has undergone a major architectural evolution: the UI layer migrated from vanilla CSS to **Tailwind CSS v4 + shadcn/ui**, the database schema expanded from 17 models to **50+ models**, and numerous enterprise features were added including a loyalty program, gift cards, referral system, dynamic pricing engine, fraud detection, feature flags/A/B testing, Sentry error tracking, and a scheduled email queue system.

---

## 2. Technology Stack

### 2.1 Core Framework & Runtime

| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | Next.js (App Router, Turbopack) | 16.1.6 |
| **Language** | TypeScript (strict mode) | ^5 |
| **UI Library** | React | 19.2.3 |
| **Runtime** | Node.js (Alpine) | 22 |
| **Build Output** | Standalone (optimized for Docker) | — |

### 2.2 Backend & Data

| Layer | Technology | Version |
|-------|-----------|---------|
| **ORM** | Prisma Client | 7.5.0 |
| **DB Adapter** | @prisma/adapter-pg | 7.5.0 |
| **Database** | PostgreSQL (Alpine) | 17 |
| **DB Driver** | pg (node-postgres) | ^8.20.0 |
| **Authentication** | jose (JWT) + bcryptjs | ^6.2.1 / ^3.0.3 |
| **Google Auth** | google-auth-library | ^10.6.2 |
| **Payment Gateway** | Iyzico (iyzipay SDK) | ^2.0.65 |
| **Email (Primary)** | Resend | ^6.9.4 |
| **Email (Fallback)** | @sendgrid/mail | ^8.1.6 |
| **Image Processing** | sharp | ^0.34.5 |
| **CAPTCHA** | hCaptcha (@hcaptcha/react-hcaptcha) | ^2.0.2 |
| **Error Tracking** | @sentry/nextjs | ^10.47.0 |
| **Scheduled Tasks** | node-cron | ^4.2.1 |

### 2.3 Frontend Libraries

| Library | Purpose | Version |
|---------|---------|---------|
| **Radix UI** | Headless UI primitives (20+ components) | latest |
| **Lucide React** | Icon system | ^0.577.0 |
| **GSAP** | Animations (hero slider, scroll effects) | ^3.14.2 |
| **Leaflet** | Interactive maps (tour routes, meeting points) | ^1.9.4 |
| **cmdk** | Command palette | ^1.1.1 |
| **Sonner** | Toast notifications | ^2.0.7 |
| **next-themes** | Dark mode support | ^0.4.6 |
| **Google Fonts** | Typography (Outfit, Playfair Display, Inter) | via next/font |

### 2.4 Styling

| Aspect | Detail |
|--------|--------|
| **CSS Framework** | Tailwind CSS v4 with @tailwindcss/postcss plugin |
| **Component Library** | shadcn/ui (35+ components via Radix UI primitives) |
| **Utility Libraries** | class-variance-authority, clsx, tailwind-merge |
| **Design Tokens** | CSS custom properties in tokens.css |
| **Typography** | Outfit (body), Playfair Display (headings), Inter (admin) |
| **Responsive** | Mobile-first with Tailwind breakpoints |
| **CSS Files** | globals.css, tailwind.css, tokens.css, primitives.css |

### 2.5 Forms & Validation

| Library | Purpose | Version |
|---------|---------|---------|
| **react-hook-form** | Form state management | ^7.72.1 |
| **@hookform/resolvers** | Schema-based validation | ^5.2.2 |
| **zod** | Runtime type validation | ^4.3.6 |

### 2.6 State Management

| Library | Purpose | Version |
|---------|---------|---------|
| **Zustand** | Client state stores (discovery prefs, recently viewed) | ^5.0.12 |
| **React Context** | Auth, Cart, Currency, i18n, Site Settings (7 providers) | — |

### 2.7 DevDependencies

| Package | Purpose | Version |
|---------|---------|---------|
| prisma | CLI for migrations & schema management | ^7.5.0 |
| tsx | TypeScript execution (seed & utility scripts) | ^4.21.0 |
| dotenv | Environment variable loading (dev only) | ^17.3.1 |
| eslint | Linting (next/core-web-vitals + typescript) | ^9 |
| prettier | Code formatting | ^3.8.1 |
| prettier-plugin-tailwindcss | Tailwind class sorting | ^0.7.2 |
| vitest | Unit testing framework | ^4.1.2 |
| @vitest/coverage-v8 | Code coverage | ^4.1.2 |
| husky | Git hooks (pre-commit) | ^9.1.7 |
| lint-staged | Run linters on staged files | ^16.4.0 |
| isomorphic-dompurify | XSS prevention (sanitization) | ^3.7.1 |

---

## 3. Project Architecture

### 3.1 Directory Structure

```
sealand-next/
├── prisma/
│   ├── schema.prisma              # Database schema (50+ models, 10+ enums)
│   ├── seed.ts                    # Database seeding script
│   └── migrations/                # 16+ migration files
├── scripts/
│   ├── BACKUP_SETUP.md            # Database backup documentation
│   ├── backup-db.sh               # PostgreSQL backup script
│   ├── migrate-options.ts         # Tour option migration helper
│   ├── reconcile-images.ts        # Image URL reconciliation
│   └── repair-slots.ts            # Availability slot repair
├── _pdp-archive/                  # Archived PDP components (excluded from build)
├── src/
│   ├── proxy.ts                   # Middleware: auth, CSRF, rate limiting
│   ├── app/                       # Next.js App Router
│   │   ├── layout.tsx             # Root layout (metadata, fonts, JSON-LD)
│   │   ├── page.tsx               # Homepage (Server Component, force-dynamic)
│   │   ├── robots.ts              # SEO robots.txt generator
│   │   ├── sitemap.ts             # SEO sitemap.xml generator
│   │   ├── error.tsx              # Error boundary
│   │   ├── global-error.tsx       # Global error boundary
│   │   ├── home/                  # Homepage data, components, hooks, utils
│   │   ├── api/                   # 50+ API route files (see Section 5)
│   │   ├── admin/                 # Admin panel (dashboard + sub-pages)
│   │   ├── tours/                 # Tour catalog + detail pages
│   │   ├── blog/                  # Blog list + detail pages
│   │   ├── checkout/              # Payment flow (+ success/failure pages)
│   │   ├── profile/               # User profile (tabbed)
│   │   ├── login/                 # Login page
│   │   ├── cart/                  # Shopping cart page
│   │   ├── packages/              # Package builder
│   │   ├── wishlist/              # Favorite tours
│   │   ├── contact/               # Contact form + map
│   │   ├── about/                 # About page
│   │   ├── faqs/                  # FAQ accordion
│   │   ├── policies/              # Privacy & refund policies
│   │   ├── terms/                 # Terms of service
│   │   ├── forgot-password/       # Password reset request
│   │   ├── reset-password/        # Password reset form
│   │   ├── activities/            # Coming Soon placeholder
│   │   ├── hotels/                # Coming Soon placeholder
│   │   └── rental_cars/           # Coming Soon placeholder
│   ├── components/
│   │   ├── Providers.tsx          # Context provider hierarchy (7 providers)
│   │   ├── Toast.tsx              # Sonner toast notification system
│   │   ├── ui/                    # 35+ shadcn/ui components (Radix-based)
│   │   ├── layout/                # Navbar, Footer, MegaMenu, MobileDrawer, LangCurrencyModal
│   │   ├── admin/                 # Admin UI (20+ files: sidebar, topbar, screens, editors)
│   │   ├── auth/                  # AuthModal
│   │   ├── cart/                  # CartSidebar
│   │   └── common/               # ReviewModal, RescheduleModal, ConfirmModal, VoucherModal, CartTimer, BookingTimeline
│   ├── context/                   # 7 React Context providers
│   │   ├── AuthContext.tsx        # JWT auth state management
│   │   ├── CartContext.tsx        # Cart & wishlist (DB-synced)
│   │   ├── CurrencyContext.tsx    # Multi-currency support (EUR/USD/TRY/GBP)
│   │   ├── I18nContext.tsx        # Internationalization (5 languages)
│   │   ├── DiscoveryPreferencesContext.tsx  # User discovery preferences
│   │   ├── RecentlyViewedContext.tsx        # Recently viewed tours
│   │   └── SiteSettingsContext.tsx          # Global site configuration
│   ├── hooks/
│   │   └── use-mobile.tsx         # Responsive breakpoint detection
│   ├── stores/                    # Zustand state management
│   │   ├── discoveryPreferences.ts  # User search prefs (localStorage)
│   │   └── recentlyViewed.ts       # Recently viewed tours persistence
│   ├── lib/                       # 29 utility & business logic modules
│   │   ├── prisma.ts              # Prisma client singleton (PrismaPg adapter, connection pooling)
│   │   ├── auth.ts                # JWT sign/verify, bcrypt, session management
│   │   ├── api-client.ts          # Frontend API bridge, CSRF token handling
│   │   ├── api-utils.ts           # Response helpers, audit logging
│   │   ├── validations.ts         # Zod schemas (login, register, bookings, contact)
│   │   ├── checkout-schemas.ts    # Checkout validation schemas
│   │   ├── pricing.ts             # Booking price calculation, promo & tax
│   │   ├── dynamic-pricing.ts     # Rules-based pricing (surge, early-bird, seasonal, group)
│   │   ├── checkout.ts            # Checkout state normalization
│   │   ├── checkout-server.ts     # Server-side checkout processing
│   │   ├── iyzipay.ts             # Iyzico payment API integration
│   │   ├── email.ts               # Email sending via Resend
│   │   ├── email-scheduler.ts     # Email scheduling & retry logic
│   │   ├── email-templates.ts     # HTML email templates
│   │   ├── reviews.ts             # Review submission & verification
│   │   ├── review-media.ts        # Review photo handling
│   │   ├── loyalty.ts             # Loyalty points & tier progression
│   │   ├── fraud-detection.ts     # Fraud risk scoring algorithm
│   │   ├── feature-flags.ts       # Feature flag evaluation & A/B testing
│   │   ├── notifications.ts       # Notification generation
│   │   ├── i18n.ts                # Translation dictionary (~42KB, 200+ keys)
│   │   ├── currency.ts            # Multi-currency exchange & formatting
│   │   ├── captcha.ts             # hCaptcha server verification
│   │   ├── csrf.ts                # CSRF token generation & validation
│   │   ├── security.ts            # Input sanitization, XSS prevention
│   │   ├── logger.ts              # Structured logging (Sentry + console)
│   │   ├── constants.ts           # App-wide constants
│   │   ├── utils.ts               # Generic utilities (clsx merge etc.)
│   │   ├── initialization.ts      # App initialization logic
│   │   └── __tests__/             # Unit tests (pricing, email, auth, fraud, security)
│   └── styles/
│       ├── globals.css            # Global styles
│       ├── tailwind.css           # Tailwind directives
│       ├── tokens.css             # CSS design tokens
│       └── primitives.css         # Radix UI primitive styles
├── public/
│   ├── fonts/                     # Inter, Outfit, Playfair (WOFF2)
│   ├── images/                    # Hero images, logos, favicon
│   ├── logolar/                   # Brand logos & TURSAB certification
│   ├── fotolar/                   # Tour & destination photos
│   └── fix-storage.html           # Storage fix utility
├── Dockerfile                     # Multi-stage Docker build (3 stages)
├── docker-compose.yml             # PostgreSQL + Next.js services
├── entrypoint.sh                  # Docker entrypoint (DB wait, migration, start)
├── cron.js                        # Self-triggering cron (cleanup + email processing, 30min)
├── prisma.config.ts               # Prisma v7 configuration
├── next.config.ts                 # Security headers, Sentry, rewrites, image config
├── tsconfig.json                  # TypeScript strict configuration
├── vitest.config.ts               # Unit test configuration
├── playwright.config.ts           # E2E test configuration (Chromium)
├── eslint.config.mjs              # ESLint flat config (next/core-web-vitals + TS)
├── postcss.config.mjs             # Tailwind CSS v4 PostCSS plugin
├── components.json                # shadcn/ui configuration
├── sentry.client.config.ts        # Sentry client-side config
├── sentry.server.config.ts        # Sentry server-side config
├── sentry.edge.config.ts          # Sentry edge runtime config
├── package.json                   # Dependencies & scripts
└── .env                           # Environment variables
```

### 3.2 Context Provider Hierarchy

```
layout.tsx (Server Component — metadata, fonts, JSON-LD)
└── Providers.tsx (Client — splash screen, back-to-top)
    └── AuthProvider (JWT session, user state, login/logout)
        └── I18nProvider (language selection, t() translation fn)
            └── CurrencyProvider (currency conversion, formatPrice)
                └── CartProvider (DB-synced cart, wishlist)
                    └── SiteSettingsProvider (global config)
                        └── DiscoveryPreferencesProvider
                            └── RecentlyViewedProvider
                                ├── Navbar (mega menu, auth modals)
                                ├── <main>{children}</main>
                                ├── Footer (newsletter, social links)
                                └── ToastContainer (Sonner notifications)
```

### 3.3 Data Flow

```
Client Components
    ↓ useAuth(), useCart(), useCurrency(), useI18n(), useSiteSettings()
Context Providers + Zustand Stores
    ↓ api-client.ts (fetch wrappers + CSRF tokens)
Next.js API Routes (/api/*)
    ↓ Middleware: CSRF validation + rate limiting + auth guards
    ↓ Prisma ORM queries (PrismaPg adapter)
PostgreSQL Database
    ↓ (webhooks & integrations)
External Services: Iyzico (payments), Resend/SendGrid (email),
                   hCaptcha, Sentry, open.er-api.com (exchange rates)
    ↓ (scheduled tasks)
Cron System: cleanup (expired carts, old logs) + email queue processing (30 min)
```

---

## 4. Database Schema

### 4.1 Overview

- **ORM:** Prisma 7.5.0 with `@prisma/adapter-pg` (native PostgreSQL driver, connection pooling)
- **Generator Output:** `src/generated/prisma/`
- **Migrations:** 16+ migrations (March 17 – April 2026)
- **Models:** 50+ | **Enums:** 10+

### 4.2 Entity-Relationship Summary

#### User & Authentication

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **User** | Core user (CUSTOMER, ADMIN, GUIDE) | → Booking[], Review[], Wishlist[], CartItem[], Post[], PasswordReset[], UserLoyalty, Referral[] |
| **PasswordReset** | Password reset tokens with expiration | → User |
| **UserLoyalty** | Loyalty tiers (BRONZE→PLATINUM), points | → User |
| **LoyaltyHistory** | Audit trail of loyalty point changes | → UserLoyalty |
| **Referral** | Referral program with reward tracking | → User (referrer & referred) |
| **GiftCard** | Digital gift cards (ACTIVE, FULLY_USED, EXPIRED, CANCELLED) | Standalone |

#### Tours & Offerings

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **Tour** | Main tour entity (40+ fields: pricing, content, media, availability) | → TourCategory, TourLocation, Media[], TourOption[], TourAvailability[] |
| **TourCategory** | Tour classification (Sunset Cruises, etc.) | → Tour[] |
| **TourLocation** | Geographic locations (Istanbul, etc.) | → Tour[] |
| **Destination** | Featured travel destinations with SEO | Standalone |
| **TourOption** | Tour variants/packages with per-option pricing | → Tour |
| **Media** | Tour images/videos/YouTube links | → Tour (cascade delete) |
| **TourAvailability** | Daily slot management (capacity/date) | → Tour |
| **CartReservation** | TTL-based slot holds (prevents double-booking) | → TourAvailability |
| **CancellationPolicy** | Tour-specific cancellation rules | → Tour |

#### Booking & Payments

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **CartItem** | DB-persistent shopping cart | → User, Tour |
| **Booking** | Confirmed bookings with Iyzipay integration | → User, Tour |
| **Refund** | Refund records with status tracking | → Booking |
| **PromoCode** | Discount codes (percent/fixed) with usage/expiration | Standalone |
| **PricingRule** | Dynamic pricing rules (SURGE, EARLY_BIRD, LAST_MINUTE, SEASONAL, GROUP) | → Tour |

#### Reviews & Social Proof

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **Review** | Multi-dimensional reviews (6 categories) | → User, Tour, ReviewRating[], ReviewPhoto[] |
| **ReviewRating** | Individual ratings (QUALITY, VALUE, GUIDE, MEETING_POINT, ITINERARY, DIFFICULTY) | → Review |
| **ReviewPhoto** | User-uploaded review photos | → Review |
| **ExternalReview** | Synced Google/TripAdvisor/Booking.com reviews | → Tour |

#### Content & Communication

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **Post** | Blog posts with SEO metadata | → User (author) |
| **Newsletter** | Email subscriber list | Standalone |
| **ContactMessage** | Contact form submissions | Standalone |
| **Notification** | In-app notifications (reminders, promos, etc.) | → User |
| **EmailQueue** | Scheduled email queue with retry logic | Standalone |
| **AuditLog** | Admin action tracking with IP & metadata | Standalone |

#### Advanced Features

| Model | Description | Key Relations |
|-------|-------------|---------------|
| **FeatureFlag** | A/B testing & feature flags with variants | Standalone |
| **ExperimentResult** | Experiment tracking & conversion data | → FeatureFlag |
| **FraudEvent** | Fraud detection scoring & action logging | → User |
| **ExchangeRate** | Multi-currency rates (base: EUR) | Standalone |
| **GalleryImage** | Public gallery items | Standalone |
| **SiteSetting** | Key-value global configuration store | Standalone |

### 4.3 Key Enums

| Enum | Values |
|------|--------|
| **Role** | `CUSTOMER`, `ADMIN`, `GUIDE` |
| **MediaType** | `IMAGE`, `VIDEO`, `YOUTUBE_LINK` |
| **BookingStatus** | `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `EXPIRED`, `REFUND_PENDING`, `REFUNDED` |
| **PaymentStatus** | `PENDING`, `PAID`, `FAILED`, `REFUNDED`, `EXPIRED` |
| **PricingRuleType** | `SURGE`, `EARLY_BIRD`, `LAST_MINUTE`, `SEASONAL`, `GROUP` |
| **LoyaltyTier** | `BRONZE`, `SILVER`, `GOLD`, `PLATINUM` |
| **GiftCardStatus** | `ACTIVE`, `FULLY_USED`, `EXPIRED`, `CANCELLED` |

### 4.4 Migration History

| # | Migration | Date | Changes |
|---|-----------|------|---------|
| 1 | `init` | 2026-03-17 | Core schema (User, Tour, Booking, Review, etc.) |
| 2 | `add_missing_models` | 2026-03-17 | Destination, GalleryImage, Newsletter, ContactMessage |
| 3 | `add_tour_status_subtitle_video` | 2026-03-18 | Tour status, subtitle, videoUrl fields |
| 4 | `add_audit_log_and_password_reset` | 2026-03-18 | AuditLog & PasswordReset models |
| 5 | `add_group_package_exchange_review_lang` | 2026-03-18 | Group packages, ExchangeRate, review language |
| 6 | `add_cart_item` | 2026-03-19 | CartItem model for DB-persistent cart |
| 7 | `add_missing_fields` | 2026-03-27 | otaPrice, importantInfo, PromoCode model |
| 8 | `add_gallery_image_url_unique` | 2026-03-28 | Unique constraint on gallery image URLs |
| 9 | `add_tour_content` | 2026-03-28 | Tour content model expansion |
| 10 | `add_performance_indexes` | 2026-03-29 | Database performance indexes |
| 11 | `phase2_availability_cancellation_search` | 2026-03-29 | TourAvailability, CancellationPolicy, search optimization |
| 12 | `review_schema_upgrade` | 2026-03-29 | Multi-dimensional reviews (ReviewRating, ReviewPhoto, ExternalReview) |
| 13 | `checkout_order_metadata` | 2026-03-30 | Checkout metadata, order tracking |
| 14 | `phase4_ag_features` | 2026-03-31 | Advanced features: loyalty, referral, gift cards, fraud detection, feature flags, notifications, email queue, dynamic pricing |
| 15 | `add_tour_options` | 2026-03-31 | TourOption model for variant pricing |
| 16 | `add_tour_featured_and_site_settings` | 2026-04-01 | Featured tours, SiteSetting model |

---

## 5. API Layer

### 5.1 Overview

- **Total Routes:** 50+ route files
- **Auth Protection:** JWT middleware for `/profile/*` and `/admin/*`
- **CSRF Protection:** Token validation on all mutation methods (POST, PUT, DELETE)
- **Rate Limiting:** In-memory Map, 10 req/min on sensitive endpoints
- **Response Format:** Consistent `{ success, data?, error? }` via `api-utils.ts`

### 5.2 Complete API Inventory

#### Authentication (9 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | JWT login, sets HTTP-only cookie (force-dynamic) |
| POST | `/api/auth/register` | User registration with hCaptcha |
| POST | `/api/auth/logout` | Cookie clearing |
| GET | `/api/auth/me` | Current user from JWT |
| POST | `/api/auth/change-password` | bcrypt verify + hash |
| POST | `/api/auth/forgot-password` | Send reset email with token |
| POST | `/api/auth/reset-password` | Token-based password reset |
| GET | `/api/auth/verify-email` | Email verification |
| GET | `/api/auth/csrf` | CSRF token endpoint |

#### Tours & Catalog (8 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/tours` | List (with filters) / Create |
| GET/PATCH/DELETE | `/api/tours/[id]` | Detail / Update / Delete |
| GET/POST | `/api/categories` | Tour categories CRUD |
| GET/PATCH/DELETE | `/api/locations/[id]` | Location CRUD |
| GET/PATCH/DELETE | `/api/destinations/[id]` | Destination CRUD |

#### Bookings & Payments (5 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/bookings` | List / Create booking |
| GET/PATCH/DELETE | `/api/bookings/[id]` | Detail / Update / Cancel |
| POST | `/api/payments/initialize` | Iyzico CheckoutForm v2 init |
| POST | `/api/payments/callback` | Iyzico webhook handler |
| POST | `/api/promo` | Promo code validation |

#### User & Profile (7 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/PUT | `/api/profile` | View / Update profile |
| POST | `/api/profile/avatar` | Profile photo upload |
| GET | `/api/profile/reviews` | User's own reviews |
| GET/POST/DELETE | `/api/wishlist` | Favorites management |
| GET/POST/DELETE | `/api/cart` | DB-persistent cart |
| POST | `/api/cart/abandoned` | Abandoned cart recovery |

#### Content (8 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/posts` | Blog posts CRUD |
| GET | `/api/posts/[slug]` | Blog detail by slug |
| GET/POST | `/api/gallery` | Gallery images CRUD |
| DELETE | `/api/gallery/[id]` | Gallery image deletion |
| GET/POST | `/api/reviews` | Reviews list / create |
| PATCH/DELETE | `/api/reviews/[id]` | Review update / delete |
| POST | `/api/reviews/[id]/photos` | Review photo upload |

#### Communication (3 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/contact` | Contact form submissions |
| PATCH/DELETE | `/api/contact/[id]` | Contact message management |
| POST | `/api/newsletter` | Newsletter subscription |

#### Advanced Features (7 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/loyalty` | Loyalty program actions & status |
| GET/POST | `/api/referral` | Referral program management |
| GET/POST | `/api/gift-cards` | Gift card creation & validation |
| GET/POST | `/api/notifications` | In-app notifications CRUD |
| POST | `/api/experiments` | Feature flag / A/B test tracking |
| GET | `/api/rates` | Public exchange rates |
| GET/POST | `/api/settings` | Site settings (public read, admin write) |

#### Admin (8 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard statistics + sparklines |
| GET | `/api/admin/audit-logs` | Audit log viewer |
| POST | `/api/admin/process-emails` | Process email queue |
| POST | `/api/admin/sync-external-reviews` | Sync Google/TripAdvisor reviews |
| POST | `/api/admin/sync-rates` | Exchange rate sync trigger |
| GET/PATCH | `/api/admin/users` | User management |
| PATCH/DELETE | `/api/admin/users/[id]` | User detail management |
| GET/POST | `/api/admin/settings` | Admin site settings |
| GET/POST/PATCH/DELETE | `/api/admin/tours` | Admin tour management |

#### System (5 routes)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check (DB status + uptime) |
| POST | `/api/cron/cleanup` | Expired cart/reservation cleanup |
| POST | `/api/cron/emails` | Scheduled email queue processing |
| POST | `/api/upload` | File upload (admin) |
| GET | `/api/serve-upload/[...path]` | Serve runtime-uploaded files |
| GET | `/api/images` | Image optimization/proxy |

---

## 6. Authentication & Authorization

### 6.1 Authentication Flow

1. **Login:** `POST /api/auth/login` → bcrypt password verification → JWT signed with `jose` → HTTP-only cookie (`sealand_token`)
2. **Session Check:** `GET /api/auth/me` → JWT verification → returns user object
3. **Refresh:** `AuthContext.refreshUser()` re-fetches `/api/auth/me` on mount
4. **Logout:** `POST /api/auth/logout` → cookie cleared with `maxAge: 0`
5. **CSRF:** All mutation requests include CSRF token from `csrf_token` cookie

### 6.2 JWT Configuration

- **Library:** `jose` (Edge Runtime compatible)
- **Algorithm:** HS256
- **Expiry:** 7 days
- **Cookie:** `sealand_token`, HTTP-only, SameSite=Lax
- **Secure flag:** Dynamic — `true` only when `NODE_ENV=production` AND `NEXT_PUBLIC_BASE_URL` starts with `https`

### 6.3 Middleware Guards (`src/proxy.ts`)

The proxy.ts middleware (replaces middleware.ts) provides:

- **Rate Limiting:** 10 requests/minute on sensitive endpoints (`/api/auth/login`, `/api/auth/register`, `/api/contact`, `/api/bookings`, `/api/payments/initialize`)
- **CSRF Validation:** Validates CSRF tokens on all POST, PUT, DELETE requests
- **Protected Routes:** `/profile/*` — requires valid JWT
- **Admin Routes:** `/admin/*` — requires JWT with `role === "ADMIN"`
- **CSRF Cookie:** Ensures `csrf_token` cookie exists on every response
- **Rate Limit Map:** In-memory Map with 10,000 entry cap and automatic pruning

### 6.4 Password Security

- **Hashing:** bcryptjs (server-side)
- **Password Reset:** Token-based flow via email (Resend) with expiration
- **Validation:** Minimum 8 chars, must include uppercase, lowercase, and digit

---

## 7. Payment System

### 7.1 Iyzico Integration

- **SDK:** `iyzipay` v2.0.65 (CommonJS, loaded via `require()`)
- **Flow:** CheckoutForm v2 (hosted payment page)
- **Endpoints:**
  - `POST /api/payments/initialize` — creates Iyzico checkout form, returns `paymentPageUrl`
  - `POST /api/payments/callback` — webhook handler, updates booking status
- **Environment:** Sandbox (`sandbox-api.iyzipay.com`) or Production (`api.iyzipay.com`)
- **Booking Integration:** On successful payment, `Booking.status` → `PAID`, `iyzicoPaymentId` stored

### 7.2 Pricing Architecture

- **Centralized:** `lib/pricing.ts` — `calculateBookingPrice(tour, adultCount, childCount)`
- **Pricing Types:** PER_PERSON, PER_HOUR
- **Discounts:** Per-traveler-type discounts (adult/child/infant)
- **Combo Discounts:** Group package tours with `comboDiscount` percentage
- **Currency:** Base currency is EUR; live conversion to USD, TRY, GBP

---

## 8. Email System

### 8.1 Email Infrastructure

- **Primary Provider:** Resend v6.9.4
- **Fallback Provider:** SendGrid (@sendgrid/mail v8.1.6)
- **Lazy Initialization:** `getResend()` function to avoid build-time failures in Docker
- **From Address:** `noreply@sealandtrip.com`
- **Admin Email:** `info@sealandtrip.com`

### 8.2 Email Queue System

The project now includes a scheduled email queue (`EmailQueue` model) with:
- **Scheduling:** Emails can be scheduled for future delivery (reminders, follow-ups)
- **Retry Logic:** Failed emails are retried with exponential backoff
- **Processing:** Cron job runs every 30 minutes via `cron.js` → `/api/cron/emails`
- **Templates:** Separate template engine in `email-templates.ts`

### 8.3 Email Templates

| Template | Trigger | Content |
|----------|---------|---------|
| Welcome | User registration | Greeting + getting started guide |
| Booking Confirmation | Successful payment | Tour details, date, total price |
| Payment Receipt | Payment processed | Transaction ID, billing details |
| Cancellation | Booking cancelled | Refund information |
| Password Reset | Forgot password | Reset token link |
| Booking Reminder | Pre-tour (scheduled) | Upcoming tour details & preparation info |
| Review Request | Post-tour (scheduled) | Request for review with direct link |
| Promo/Newsletter | Admin-triggered | Marketing & promotional content |

---

## 9. Security

### 9.1 HTTP Security Headers (next.config.ts)

| Header | Value |
|--------|-------|
| `X-DNS-Prefetch-Control` | `on` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `Content-Security-Policy` | Detailed policy allowing hCaptcha, Google Fonts, OpenStreetMap tiles |

### 9.2 Application Security

| Feature | Implementation |
|---------|---------------|
| **CSRF Protection** | Double-submit cookie pattern (`csrf.ts`), validated on all mutations |
| **Rate Limiting** | In-memory Map, 10 req/min, auto-pruning at 10K entries |
| **CAPTCHA** | hCaptcha on registration and contact forms |
| **Input Sanitization** | `security.ts` + isomorphic-dompurify — XSS prevention, HTML stripping |
| **Fraud Detection** | Risk scoring algorithm (`fraud-detection.ts`), IP velocity checks, `FraudEvent` model |
| **Audit Logging** | `AuditLog` model tracking admin actions with IP, user, metadata |
| **CORS** | Same-origin policy enforced |
| **File Upload** | MIME type validation, directory isolation |
| **Password Hashing** | bcryptjs (server-side only) |
| **Form Validation** | Zod schemas at API boundary (`validations.ts`, `checkout-schemas.ts`) |

### 9.3 Content Security Policy Details

- **Scripts:** `self`, `unsafe-inline`, `unsafe-eval`, hCaptcha domains
- **Styles:** `self`, `unsafe-inline`, Google Fonts, unpkg (Leaflet CSS), hCaptcha
- **Fonts:** `self`, Google Fonts (`fonts.gstatic.com`)
- **Images:** `self`, `data:`, `blob:`, OpenStreetMap tiles, `flagcdn.com`
- **Frames:** hCaptcha only

---

## 10. Internationalization & Localization

### 10.1 Multi-Language Support (I18nContext)

| Language | Code |
|----------|------|
| English | `en` (default) |
| Turkish | `tr` |
| Russian | `ru` |
| Spanish | `es` |
| French | `fr` |

- **Dictionary Size:** ~42KB, 200+ translation keys
- **Usage:** `const { t } = useI18n(); t('hero_title')`

### 10.2 Multi-Currency Support (CurrencyContext)

| Currency | Symbol | Live Rate Source |
|----------|--------|-----------------|
| EUR | € | Base currency |
| USD | $ | `open.er-api.com` |
| TRY | ₺ | `open.er-api.com` |
| GBP | £ | `open.er-api.com` |

- **Caching:** `ExchangeRate` model in DB with admin sync endpoint
- **Fallback:** Hardcoded rates if API unavailable

---

## 11. SEO Implementation

| Feature | Implementation |
|---------|---------------|
| **Metadata API** | `generateMetadata()` on tour detail and blog pages |
| **JSON-LD** | TravelAgency schema in root layout; TouristTrip on tour pages |
| **Sitemap** | Dynamic `sitemap.ts` — static pages + all tours + all blog posts |
| **Robots.txt** | Blocks `/admin`, `/profile`, `/checkout`, `/api` |
| **Image Optimization** | `next/image` with AVIF & WebP formats |
| **Semantic HTML** | Proper heading hierarchy, `<article>`, `<section>`, `<nav>` |
| **Fonts** | Self-hosted via `next/font` (no CLS) |

---

## 12. Deployment Architecture

### 12.1 Infrastructure

| Component | Detail |
|-----------|--------|
| **VPS Provider** | Hostinger |
| **VPS Specs** | 2 vCPU, 8 GB RAM, 100 GB SSD, Ubuntu 24.04 LTS |
| **Location** | Frankfurt, Germany |
| **IP** | 187.124.170.232 |
| **PaaS** | Coolify (self-hosted) |
| **Reverse Proxy** | Traefik (managed by Coolify) |
| **Domain** | `sealandtrip.com` (planned) — currently using sslip.io / DuckDNS |

### 12.2 Docker Configuration

#### Multi-Stage Dockerfile (3 stages)

1. **deps** (node:22-alpine): `npm ci` → `prisma generate` → produces `node_modules` + Prisma Client
2. **builder** (node:22-alpine): Copies deps → `npm run build` → produces standalone output
3. **runner** (node:22-alpine): Minimal production image with standalone output, Prisma CLI for migrations

**Key Features:**
- Non-root user (`nextjs:nodejs`, UID 1001)
- Telemetry disabled (`NEXT_TELEMETRY_DISABLED=1`)
- Auto-migration on startup: `CMD ["sh", "-c", "npx prisma migrate deploy && node server.js"]`
- Volume mounts for `/app/public/uploads`, `/app/public/fotolar`, `/app/public/logolar`

#### docker-compose.yml Services

| Service | Image | Purpose |
|---------|-------|---------|
| **db** | `postgres:17-alpine` | PostgreSQL database with health check |
| **app** | Built from Dockerfile | Next.js application |

**Networking:** Bridge network (`sealand-net`) connecting both services.  
**Volumes:** `postgres_data`, `uploads_data`, `fotolar_data`, `logolar_data`

### 12.3 Environment Variables

| Variable | Scope | Purpose |
|----------|-------|---------|
| `DATABASE_URL` | Build + Runtime | PostgreSQL connection string |
| `JWT_SECRET` | Build + Runtime | JWT signing key |
| `NEXT_PUBLIC_BASE_URL` | Build + Runtime | Public URL for the application |
| `NODE_ENV` | Runtime | `production` |
| `RESEND_API_KEY` | Runtime | Email service API key |
| `FROM_EMAIL` | Runtime | Sender email address |
| `ADMIN_EMAIL` | Runtime | Admin notification email |
| `IYZICO_API_KEY` | Runtime | Payment gateway API key |
| `IYZICO_SECRET_KEY` | Runtime | Payment gateway secret |
| `IYZICO_BASE_URL` | Runtime | Payment API endpoint |
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | Build + Runtime | hCaptcha frontend key |
| `HCAPTCHA_SECRET_KEY` | Runtime | hCaptcha backend verification |

### 12.4 Upload Handling

Runtime-uploaded files are served via a rewrite rule in `next.config.ts`:
```
/uploads/:path* → /api/serve-upload/:path*
```
This ensures uploaded files persist across container rebuilds via Docker volumes.

---

## 13. Next.js Configuration

### 13.1 Build Configuration (next.config.ts)

| Setting | Value | Purpose |
|---------|-------|---------|
| `output` | `"standalone"` | Optimized for Docker deployment |
| `serverExternalPackages` | `["iyzipay"]` | Exclude from bundling (CJS module) |
| `images.formats` | `["image/avif", "image/webp"]` | Modern image formats |
| `images.remotePatterns` | `https://**` | All HTTPS image sources |

### 13.2 TypeScript Configuration

| Setting | Value |
|---------|-------|
| `target` | ES2017 |
| `strict` | true |
| `module` | esnext |
| `moduleResolution` | bundler |
| `jsx` | react-jsx |
| `paths` | `@/* → ./src/*` |

---

## 14. Logging & Monitoring

### 14.1 Sentry Error Tracking

- **Package:** @sentry/nextjs v10.47.0
- **Configs:** `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`
- **Integration:** Wrapped in `next.config.ts` via `withSentryConfig()`
- **Coverage:** Client-side errors, server-side exceptions, edge runtime errors
- **Source Maps:** Uploaded during build (disabled for client bundles to reduce size)

### 14.2 Application Logger (`lib/logger.ts`)

- **Output:** Structured logging to Sentry and console
- **Levels:** `info`, `warn`, `error`
- **Events:** Structured event types (`TOURS_ERROR`, `AUTH_ME_ERROR`, `RATE_LIMIT_HIT`, etc.)

### 14.3 Audit Logging

- **Model:** `AuditLog` in PostgreSQL
- **Helper:** `logAudit(userId, email, action, targetType, targetId, metadata, ip)`
- **Tracked Actions:** CRUD operations on tours, users, bookings, reviews, posts
- **Admin View:** Dedicated audit log screen in admin panel

### 14.4 Cron System

- **File:** `cron.js` (self-triggering via `node-cron`)
- **Schedule:** Every 30 minutes
- **Jobs:**
  - `/api/cron/cleanup` — Expired cart reservations, old logs, expired gift cards
  - `/api/cron/emails` — Process scheduled email queue (reminders, follow-ups)

---

## 15. Admin Panel

### 15.1 Architecture

- **Layout:** `admin/layout.tsx` with `AdminLayoutShell` (sidebar + topbar)
- **Components:** `AdminSidebar.tsx`, `AdminTopbar.tsx`, `AdminContent.tsx`
- **Error Handling:** `admin/error.tsx` error boundary
- **Auth Guard:** Middleware enforces `role === "ADMIN"` on all `/admin/*` routes

### 15.2 Dashboard Screens (12+)

| Screen | Component | Features |
|--------|-----------|----------|
| **Overview** | `OverviewScreen` | Stats cards, sparkline charts, recent activity |
| **Tours** | `ToursScreen` | CRUD, status toggle, filtering |
| **Bookings** | `BookingsScreen` | List with status filters, detail view |
| **Users** | `UsersScreen` | Role management, account actions |
| **Reviews** | via admin routes | Approval workflow, admin replies |
| **Newsletter** | via admin routes | Subscriber list management |
| **Destinations** | via admin routes | Featured destinations management |
| **Blog Posts** | via admin routes | CRUD with status (draft/published) |
| **Locations** | `LocationsScreen` | Tour location management |
| **Gallery** | `GalleryScreen` | Image management, drag-drop sorting |
| **Audit Log** | `AuditScreen` | Full audit trail viewer |
| **Messages** | `MessagesInbox` | Contact form inbox |
| **Categories** | `CategoriesEditor` | Tour category CRUD |
| **Homepage** | `HomepageEditor` | Featured tours & collections |
| **Settings** | `SiteSettingsEditor` | Global site configuration |

### 15.3 Admin Sub-Pages

| Page | Path | Features |
|------|------|----------|
| **Add/Edit Tour** | `/admin/add-tour` | Multi-section form, variant pricing (TourOptions), itinerary builder, gallery upload with drag-drop sorting, map integration |
| **Add/Edit Post** | `/admin/add-post` | Block-based editor (text, heading, quote, image, gallery, slider, list), SEO score, readability analysis |
| **Gallery Management** | `/admin/gallery` | Bulk upload, metadata editing |

---

## 16. Frontend Pages

### 16.1 Public Pages

| Page | Path | Key Features |
|------|------|-------------|
| **Homepage** | `/` | Hero slider (GSAP), search with autocomplete, destination cards, featured tours, reviews section |
| **Tours Catalog** | `/tours` | Multi-filter (location, category, duration, price range), sort options, video modal, responsive grid |
| **Tour Detail** | `/tours/[id]` | Gallery grid + lightbox, booking form (date + guests), itinerary timeline with Leaflet map, reviews, social sharing, similar tours carousel |
| **Blog List** | `/blog` | Category tabs, post cards with reading time |
| **Blog Detail** | `/blog/[slug]` | Block-based content renderer, reading progress bar, related tours sidebar |
| **Checkout** | `/checkout` | Cart summary, contact form, Iyzico payment integration |
| **Cart** | `/cart` | Date-grouped cart items, hold timer, item removal |
| **Packages** | `/packages` | Multi-tour package builder with tiered discounts |
| **Contact** | `/contact` | Form with hCaptcha, interactive Leaflet map, contact cards |
| **Wishlist** | `/wishlist` | Saved tours grid with removal |
| **FAQs** | `/faqs` | Accordion-style Q&A |
| **About** | `/about` | Company info, team, partners |
| **Policies** | `/policies` | Privacy & refund policies |
| **Terms** | `/terms` | Terms of service |

### 16.2 User Pages

| Page | Path | Key Features |
|------|------|-------------|
| **Profile** | `/profile` | 4 tabs: Info (edit name/email, avatar upload), Bookings (history, status, cancel), Security (change password with strength indicator), Favorites |
| **Forgot Password** | `/forgot-password` | Email input for reset link |
| **Reset Password** | `/reset-password` | Token-based new password form |

---

## 17. Seed Data

The `prisma/seed.ts` script populates the database with initial data:

| Entity | Count | Examples |
|--------|-------|---------|
| **Tour Categories** | 4 | Sunset Cruises, Dinner Shows, Private Yachts, City Tours |
| **Tour Locations** | 7 | Istanbul, Bursa, Cappadocia, Izmir, Pamukkale, Sile, Sapanca |
| **Destinations** | 5 | Featured travel destinations |
| **Tours** | 8 | Sample tours across categories |
| **Admin User** | 1 | `admin@sealandtrip.com` |
| **Blog Posts** | 2 | Sample blog articles |

---

## 18. Build & Development Commands

```bash
# Development
npm run dev          # Start dev server (Turbopack)

# Production
npm run build        # Build standalone output
npm start           # Start production server

# Database
npx prisma generate  # Generate Prisma Client
npx prisma migrate dev --name <name>  # Create migration (dev)
npx prisma migrate deploy             # Apply migrations (prod)
npm run seed         # Seed database (tsx prisma/seed.ts)

# Linting & Formatting
npm run lint         # ESLint check
npm run lint:fix     # ESLint auto-fix
npm run format       # Prettier format
npm run format:check # Prettier check

# Testing
npm run test         # Vitest unit tests
npm run test:watch   # Vitest watch mode
npm run test:coverage # Vitest with V8 coverage

# Type Checking
npm run typecheck    # tsc --noEmit
```

---

## 19. Known Limitations & Future Roadmap

### 19.1 Current Limitations

| Area | Detail |
|------|--------|
| **Domain** | No custom domain yet — using DuckDNS/sslip.io |
| **HTTPS** | Not yet configured — HTTP only |
| **Payment** | Iyzico sandbox mode (not yet live) |
| **Rate Limiting** | In-memory only — resets on container restart |
| **CI/CD** | No automated pipeline — manual deploy via Coolify |
| **E2E Tests** | Playwright configured but no test suites written yet |
| **Redis** | No Redis — rate limiting and caching are in-memory |

### 19.2 Completed Since Last Review (March 28)

| Feature | Status |
|---------|--------|
| **Tailwind CSS v4 + shadcn/ui migration** | ✅ Complete — 35+ UI components |
| **Sentry error tracking** | ✅ Integrated (client + server + edge) |
| **Unit tests (Vitest)** | ✅ Tests exist for pricing, email, auth, fraud, security |
| **Pre-commit hooks (Husky + lint-staged)** | ✅ Configured |
| **CSRF protection** | ✅ Double-submit cookie pattern |
| **Email queue system** | ✅ Scheduled processing with retry logic |
| **Loyalty program** | ✅ 4-tier system (BRONZE→PLATINUM) |
| **Referral system** | ✅ Referral codes + reward on first booking |
| **Gift cards** | ✅ Digital cards with balance tracking |
| **Dynamic pricing engine** | ✅ 5 rule types (surge, early-bird, etc.) |
| **Fraud detection** | ✅ Risk scoring + FraudEvent logging |
| **Feature flags / A/B testing** | ✅ Variant allocation + conversion tracking |
| **Tour availability system** | ✅ TourAvailability + CartReservation (TTL slot holds) |
| **Multi-dimensional reviews** | ✅ 6 rating categories + photos + external reviews |
| **Notification system** | ✅ In-app notifications |
| **Site settings system** | ✅ Key-value config via SiteSetting model |
| **Tour options/variants** | ✅ TourOption model with per-option pricing |
| **Cancellation policies** | ✅ Tour-specific cancellation rules |
| **Refund tracking** | ✅ Refund model with status tracking |
| **Google Auth** | ✅ google-auth-library integrated |
| **SendGrid fallback** | ✅ @sendgrid/mail as backup email provider |
| **Prettier + Tailwind plugin** | ✅ Code formatting with class sorting |
| **react-hook-form + Zod** | ✅ Form state management + runtime validation |
| **Zustand stores** | ✅ Discovery preferences, recently viewed |
| **Dark mode support** | ✅ next-themes integrated |
| **Database performance indexes** | ✅ Migration #10 |

### 19.3 Remaining Priorities

| Priority | Feature |
|----------|---------|
| **P0** | Custom domain (`sealandtrip.com`) + SSL/HTTPS |
| **P0** | Iyzico production API keys |
| **P1** | Cloudflare DNS + WAF + CDN |
| **P1** | Playwright E2E test suites |
| **P2** | Performance optimization (LCP, CLS, FID) |
| **P2** | E-ticket with QR code generation |
| **P2** | iCal calendar download for bookings |
| **P3** | Push notifications (web) |
| **P3** | Analytics dashboard (custom vs GA) |

---

## 20. Project Statistics

| Metric | Value |
|--------|-------|
| Total Pages | 22+ (19 public directories + admin sub-pages) |
| API Routes | 50+ route files |
| Database Models | 50+ |
| Database Enums | 10+ |
| Database Migrations | 16+ |
| Context Providers | 7 |
| Zustand Stores | 2 |
| Lib Modules | 29 |
| Unit Test Files | 5 (pricing, email, auth, fraud, security) |
| shadcn/ui Components | 35+ |
| Admin Components | 20+ |
| CSS Files | 4 (Tailwind-based) |
| Supported Languages | 5 (en, tr, ru, es, fr) |
| Supported Currencies | 4 (EUR, USD, TRY, GBP) |
| Translation Keys | 200+ |
| External Integrations | 7 (Iyzico, Resend, SendGrid, hCaptcha, Sentry, Google Auth, open.er-api.com) |
| Docker Stages | 3 (deps → builder → runner) |
| Cron Jobs | 2 (cleanup + email processing, every 30 min) |
| Dev Tooling | ESLint, Prettier, Husky, lint-staged, Vitest, Playwright |

---

## 21. Feature Matrix

| Feature | Implementation | Status |
|---------|----------------|--------|
| **User Auth (JWT)** | jose + bcryptjs, HTTP-only cookies | ✅ Production |
| **Google Auth** | google-auth-library | ✅ Integrated |
| **CSRF Protection** | Double-submit cookie (`csrf.ts`) | ✅ Production |
| **Payment Processing** | Iyzipay CheckoutForm v2 + webhooks | ✅ Sandbox |
| **Email (Primary)** | Resend, scheduled queue, HTML templates | ✅ Production |
| **Email (Fallback)** | SendGrid | ✅ Configured |
| **Bookings** | Cart reservation system (TTL slot locking) | ✅ Production |
| **Multi-Dimensional Reviews** | 6 categories, photos, external sync | ✅ Production |
| **Loyalty Program** | 4 tiers (BRONZE→PLATINUM), points, history | ✅ Production |
| **Referral System** | Referral codes, reward on first booking | ✅ Production |
| **Gift Cards** | Digital cards, balance tracking, expiration | ✅ Production |
| **Dynamic Pricing** | 5 rules: surge, early-bird, last-minute, seasonal, group | ✅ Production |
| **Feature Flags / A/B Testing** | Variant allocation, conversion tracking | ✅ Production |
| **Fraud Detection** | Risk scoring, IP velocity, FraudEvent logging | ✅ Production |
| **Multi-Currency** | EUR/USD/TRY/GBP, live exchange rates | ✅ Production |
| **Multilingual (i18n)** | 5 languages, 200+ keys | ✅ Production |
| **SEO** | Robots, sitemap, JSON-LD, meta tags | ✅ Production |
| **Admin Dashboard** | 12+ screens, full CRUD, audit trail | ✅ Production |
| **Blog/CMS** | Block-based editor, SEO scoring | ✅ Production |
| **Newsletter** | Subscription management | ✅ Production |
| **Contact System** | Form + admin inbox | ✅ Production |
| **Maps** | Leaflet for tour locations | ✅ Production |
| **CAPTCHA** | hCaptcha (registration, contact) | ✅ Production |
| **Error Tracking** | Sentry (client + server + edge) | ✅ Production |
| **Dark Mode** | next-themes | ✅ Integrated |
| **Notifications** | In-app notification system | ✅ Production |
| **Site Settings** | Key-value global config | ✅ Production |
| **Tour Options/Variants** | Per-option pricing | ✅ Production |
| **Cancellation Policies** | Tour-specific rules | ✅ Production |
| **Refund Tracking** | Status-based refund model | ✅ Production |

---

*This documentation was auto-generated from a comprehensive analysis of the `sealand-next` project source code, configuration files, Prisma schema, and project planning documents.*

*Last full scan: 4 April 2026*

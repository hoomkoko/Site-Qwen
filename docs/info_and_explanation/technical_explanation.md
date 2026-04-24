# SeaLand Platform Technical Explanation

> Purpose: this document explains the SeaLand codebase in technical depth.  
> Audience: engineers, technical operators, and future maintainers.  
> Last updated: 24 April 2026.  
> Repository status: monorepo with a customer storefront, a dedicated super-admin, and shared packages.

## 1. Executive Summary

SeaLand is a full-stack tourism commerce and operations platform for SeaLand Trip. The system has two primary product surfaces:

- `apps/storefront`: the public customer-facing storefront where visitors browse tours, select options, book experiences, pay, review, and manage their accounts.
- `apps/super-admin`: the internal operating system for SeaLand staff to manage tours, options, homepage content, media, taxonomy, bookings, reporting, users, reviews, and settings.

The repository is intentionally not a generic marketplace or supplier platform. The product direction is SeaLand-specific: tour-first catalog management, operational booking visibility, media workflows, structured governance, and storefront publishing discipline.

The platform uses Next.js App Router, React, TypeScript, Prisma, PostgreSQL, Docker, and Turbo workspaces. Shared packages hold reusable contracts, validation, authentication helpers, UI primitives, and admin SDK logic.

## 2. Product Surfaces

| Surface | Path | Purpose |
| --- | --- | --- |
| Storefront | `apps/storefront` | Public web app for tours, booking, checkout, content, customer accounts, reviews, and SEO surfaces. |
| Super-admin | `apps/super-admin` | Internal SeaLand operating system for catalog, bookings, revenue, homepage, media, taxonomy, users, and moderation. |
| Shared packages | `packages/*` | Shared contracts, validation, UI, auth helpers, and SDK logic used across product surfaces. |
| Docs | `docs/*` | Reference plans, project notes, task templates, and implementation guidance. |

## 3. Repository Layout

```text
sealand-next/
+- apps/
|  +- storefront/
|  |  +- src/app/
|  |  +- src/components/
|  |  +- src/context/
|  |  +- src/features/
|  |  +- src/lib/
|  |  +- prisma/
|  |  +- tests/
|  |  +- Dockerfile
|  |  +- package.json
|  +- super-admin/
|     +- src/app/
|     +- src/components/
|     +- src/lib/
|     +- tests/
|     +- Dockerfile
|     +- package.json
+- packages/
|  +- admin-sdk/
|  +- auth/
|  +- catalog-types/
|  +- ui/
|  +- validation/
+- docs/
|  +- info_and_explanation/
|  +- plans_to_be_implemented_last/
+- package.json
+- turbo.json
+- tsconfig.base.json
```

## 4. Workspace and Package Model

The root package is `sealand-platform` and uses npm workspaces:

```json
{
  "workspaces": ["apps/*", "packages/*"]
}
```

Primary root commands:

```bash
npm run dev
npm run dev:storefront
npm run dev:super-admin
npm run build
npm run lint
npm run typecheck
npm run test
npm run verify:super-admin-smoke
```

The root scripts use Turbo to run package-level scripts. Storefront and super-admin each own their own build, lint, typecheck, and test commands.

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js App Router |
| UI runtime | React 19 |
| Language | TypeScript |
| Workspace runner | Turbo |
| Package manager | npm |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Validation | Zod |
| Forms | React Hook Form |
| Drag and drop | `@hello-pangea/dnd` |
| Admin charts | Recharts |
| Storefront maps | Leaflet and Google Maps integrations |
| Payments | Iyzico SDK |
| Email | Resend, with SendGrid dependency present |
| Error tracking | Sentry |
| Styling | Tailwind CSS 4, CSS modules, shared CSS tokens |
| Testing | Vitest, Playwright, Node test runner in shared validation |
| Containers | Docker, standalone Next.js output |
| Deployment target | Coolify on VPS |

## 6. Storefront Application

The storefront is the public commerce surface. It owns public routes, customer interactions, checkout, SEO surfaces, and most data-backed API routes.

Current observed shape:

- 54 `page.tsx` files under `apps/storefront/src/app`.
- 112 API `route.ts` files under `apps/storefront/src/app/api`.
- Prisma schema and migrations live under `apps/storefront/prisma`.
- Generated Prisma client output is configured under `apps/storefront/src/generated/prisma`.

Important route areas:

| Route area | Purpose |
| --- | --- |
| `/` | Homepage, backed by homepage data helpers. |
| `/tours` | Public catalog listing with filters and sorting. |
| `/tours/[id]` | Tour detail page, currently resolving by id or slug. |
| `/blog` and `/blog/[slug]` | Blog list and detail pages. |
| `/cart` | Customer cart flow. |
| `/checkout` | Checkout and payment initialization. |
| `/checkout/success`, `/checkout/failure` | Payment result views. |
| `/profile` | Customer account, bookings, and related profile state. |
| `/wishlist` | Customer saved tours. |
| `/contact-us`, `/about-us`, `/faq` | Public informational pages. |
| `/privacy-policy`, `/returns-and-refunds`, `/terms-and-conditions` | Legal pages. |
| `/admin/*` | Legacy storefront admin redirects and admin support routes; dedicated operations should converge into super-admin. |
| `/api/*` | Storefront API and admin gateway endpoints. |

## 7. Super-Admin Application

The super-admin is the internal operating system for SeaLand staff. It is not intended to be a marketplace operator console.

Target workflow ownership:

| Area | Route family | Purpose |
| --- | --- | --- |
| Dashboard | `/dashboard` | Operational visibility, KPIs, tasks, revenue, bookings, readiness. |
| Tours | `/tours`, `/tours/[tourId]`, `/tours/new` | Catalog hub, Tour Studio, guided tour creation. |
| Homepage | `/homepage` | Block-based homepage editing and publishing. |
| Media | `/media` | Asset library, health, usage, repair, and embedded picker support. |
| Taxonomy | `/taxonomy/categories`, `/taxonomy/destinations` | Categories and destinations. |
| Bookings | `/bookings`, `/bookings/[bookingId]` | Booking operations and issue triage. |
| Reporting | `/reporting` | Revenue, bookings, cancellations, funnel, performance. |
| Users & Access | `/users-access` | Staff users, fixed roles, suspend/reactivate, audit history. |
| Reviews | `/reviews` | Review moderation queue. |
| Settings | `/settings/*` | True global system settings only. |

The super-admin uses a route inventory in `src/components/shell/super-admin-route-inventory.ts` to drive navigation, command palette, role visibility, and shortcuts.

## 8. Shared Packages

| Package | Purpose |
| --- | --- |
| `@sealand/admin-sdk` | Admin gateway helpers and shared admin-side API integration. |
| `@sealand/auth` | Shared role and authentication helpers. |
| `@sealand/catalog-types` | Catalog, tour, and option contract types. |
| `@sealand/ui` | Shared UI exports intended for cross-surface reuse. |
| `@sealand/validation` | Shared Zod validation and role-aware schemas. |

Shared packages must not drift into storefront-only or admin-only hacks. If product truth is shared, contracts should live here or be mirrored deliberately with tests.

## 9. Data Model

Prisma schema location:

```text
apps/storefront/prisma/schema.prisma
```

Current observed schema size:

- 46 Prisma models.
- 14 Prisma enums.

Major model groups:

| Group | Representative models |
| --- | --- |
| Users and auth | `User`, `PasswordReset`, `Role` |
| Catalog | `Tour`, `TourOption`, `TourCategory`, `TourLocation`, `Destination` |
| Availability | `TourAvailability`, `TourOptionAvailability`, `CartReservation` |
| Booking and payment | `Booking`, `PaymentStatus`, `Refund`, `RefundStatus` |
| Reviews | `Review`, `ReviewRating`, `ReviewPhoto`, `ExternalReview` |
| Media | `Media`, `GalleryImage` |
| Content | `Post`, `HomepageVersion`, `SiteSetting` |
| Governance and admin | `AuditLog`, `AdminJobRun`, `CatalogEntityVersion`, `CatalogRelease`, `CatalogQaIssue`, `CatalogEditorSession` |
| Growth and commerce | `PromoCode`, `Referral`, `GiftCard`, `LoyaltyHistory`, `UserLoyalty`, `FeatureFlag`, `ExperimentResult`, `FraudEvent` |

Important constraints:

- `Tour.slug` is optional but unique when present.
- `Tour.status` is a string field and public listing logic generally expects `active`.
- `Post.status` is used for publication filtering.
- Roles currently include customer and staff roles in the same enum.

## 10. Catalog and Tour Architecture

The tour is the main catalog entity. Storefront pages and super-admin editing both depend on the same underlying tour data.

Key tour content areas:

- title and subtitle
- description
- images and gallery
- itinerary
- meeting and logistics
- pricing
- availability
- options
- cancellation policy
- badges and merchandising
- category and location
- reviews and social proof

Tour options are modeled as child entities through `TourOption`. The product direction requires option editing to happen inside the Tour Studio context, not as a detached primary workflow.

Cross-surface rule:

- Any field that affects customer-facing booking, pricing, availability, meeting, media, or merchandising must remain aligned between storefront rendering and super-admin authoring.

## 11. Pricing, Availability, and Checkout

Relevant storefront modules:

- `src/lib/pricing.ts`
- `src/lib/dynamic-pricing.ts`
- `src/lib/checkout.ts`
- `src/lib/checkout-server.ts`
- `src/lib/checkout-schemas.ts`
- `src/lib/option-availability.ts`
- `src/lib/geofence.ts`
- `src/lib/phone-validation.ts`

Core responsibilities:

- calculate tour and option prices
- apply discounts and promo codes
- validate guest counts and age groups
- validate checkout payloads
- enforce availability rules
- reserve carts when required
- normalize checkout state for server-side payment initialization

Production requirement:

- Server-side pricing is authoritative. Client-submitted totals must never be trusted for payment confirmation or booking creation.

## 12. Payment System

The storefront integrates with Iyzico through:

- `src/lib/iyzipay.ts`
- `/api/payments/initialize`
- `/api/payments/callback`

Production payment rules:

- `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, and `IYZICO_BASE_URL` must be set in deployment secrets.
- Production must not use the sandbox Iyzico API URL.
- Payment callbacks must be idempotent.
- Paid booking state must be confirmed through Iyzico and server-side amount validation.
- Promo code and cart values must be recalculated server-side.

The active improvement plan is documented in:

```text
docs/plans_to_be_implemented_last/iyzico_plan.md
```

## 13. Authentication and Authorization

Storefront authentication uses JWT-based sessions and HTTP-only cookies. Passwords are hashed with `bcryptjs`. The auth layer requires `JWT_SECRET` in production and expects a minimum safe secret length.

Relevant files:

- `apps/storefront/src/lib/auth.ts`
- `apps/storefront/src/proxy.ts`
- `packages/auth/src/index.ts`
- `apps/super-admin/src/lib/super-admin-auth.ts`

Important behaviors:

- Storefront customer sessions and staff sessions share role concepts through the user role model.
- Super-admin access must be enforced server-side, not only by hiding UI actions.
- Fixed internal roles should be used for V1 operations.

Known role-related work:

- The product direction defines fixed internal SeaLand roles such as Super Admin, Catalog Manager, Media Manager, Booking Operations, Finance / Reporting, and Support / Content Assistant.
- Current database roles include legacy and operational values. Any role cleanup must be coordinated across storefront, super-admin, packages, and migrations.

## 14. Media and Uploads

Relevant modules:

- `src/lib/upload-storage.ts`
- `src/lib/media-automation.ts`
- `src/lib/gallery-backed-assets.ts`
- `src/lib/non-gallery-upload-assets.ts`
- `/api/upload`
- `/api/serve-upload`
- `/api/gallery`
- `/api/images`

Current container behavior:

- Storefront Docker image creates and volume-mounts `public/uploads`.
- Static assets in `public/fotolar` and `public/logolar` are baked into the image.
- Upload persistence depends on the runtime volume unless moved to external object storage.

Target direction:

- One asset truth across central media library and embedded pickers.
- Upload, replace, crop, reorder, alt text, hero assignment, usage tracking, duplicate detection, and broken asset repair.
- Cloudflare R2 is planned as a durable media storage path.

## 15. Homepage and Content

Homepage content is data-backed and should be managed as a first-class editorial workspace.

Relevant areas:

- `apps/storefront/src/app/home`
- `HomepageVersion`
- super-admin `/homepage`
- admin homepage API routes

Required homepage model:

- block id
- block type
- label/title
- visibility state
- order index
- content payload
- optional layout/config payload
- draft/published behavior

Homepage editing must not be hidden under Settings. It is operational content work.

## 16. Taxonomy

Primary taxonomy entities:

- `TourCategory`
- `TourLocation`
- `Destination`

Operational requirements:

- create and edit
- hide and show
- order
- assign media
- reference usage
- structured selectors in Tour Studio and homepage editor

Avoid free-text category or destination entry in core authoring flows.

## 17. Bookings, Reporting, and Revenue

Booking operations must be more than read-only visibility.

Required booking capabilities:

- bookings list
- filters and search
- booking detail panel
- payment status
- booking status
- cancellation status
- issue triage actions

Reporting requirements:

- revenue trend
- bookings trend
- cancellation trend
- conversion funnel
- tour performance table
- exports where useful

Primary revenue metric:

- Net revenue after cancellation.

Do not silently mix gross and net revenue in primary reporting.

## 18. Reviews

Review moderation is an operational workflow.

Relevant models:

- `Review`
- `ReviewRating`
- `ReviewPhoto`
- `ExternalReview`

Required super-admin behavior:

- pending queue
- review detail drawer
- approve
- reject
- media-bearing review inspection
- dashboard task linkage
- backlog age visibility

Dashboard task priority puts review moderation just below booking issues.

## 19. Email, Notifications, and Scheduled Work

Relevant modules:

- `src/lib/email.ts`
- `src/lib/email-scheduler.ts`
- `src/lib/email-templates.ts`
- `src/lib/notifications.ts`
- `src/lib/admin-job-runs.ts`

Relevant models:

- `EmailQueue`
- `Notification`
- `AdminJobRun`
- `Newsletter`
- `ContactMessage`

External services:

- Resend is the primary configured email provider in code.
- SendGrid dependency exists as a fallback capability.

Required production behavior:

- Email provider secrets must be set outside the repository.
- Failed email sends should be logged and recoverable where the queue is used.
- Booking emails must link to the canonical storefront domain.

## 20. SEO, Robots, and Sitemap

Relevant files:

- `apps/storefront/src/app/layout.tsx`
- `apps/storefront/src/app/robots.ts`
- `apps/storefront/src/app/sitemap.ts`
- `apps/storefront/src/app/tours/[id]/page.tsx`
- `apps/storefront/src/app/blog/[slug]/page.tsx`

Current foundations:

- Global metadata exists.
- Organization and website JSON-LD are emitted in the root layout.
- Tour detail and blog detail pages define dynamic metadata and canonical URLs.
- `robots.ts` and `sitemap.ts` exist.

Known improvement areas:

- Centralize public base URL handling.
- Ensure `NEXT_PUBLIC_BASE_URL` is correct in production.
- Filter sitemap entries to canonical public URLs.
- Tighten robots policy for private and transactional routes.
- Set noindex metadata on non-search pages.
- Set up Google Search Console and submit the sitemap.

Detailed plans:

- `docs/plans_to_be_implemented_last/seo_plan.md`
- `docs/plans_to_be_implemented_last/google_search_console_plan.md`
- `docs/plans_to_be_implemented_last/robots_txt_plan.md`
- `docs/plans_to_be_implemented_last/sitemap_plan.md`

## 21. Security Model

Security-relevant areas:

- JWT session handling
- CSRF protection
- hCaptcha verification
- HTTP security headers
- CSP in `next.config.ts`
- server-side role enforcement
- payment callback integrity
- upload validation
- structured logging and Sentry

Important rules:

- Secrets must never be committed.
- UI hiding is not authorization.
- Payment state changes must be traceable.
- Public write endpoints need abuse controls.
- Logs should diagnose failures without leaking tokens, secrets, or card data.

Detailed plan:

```text
docs/plans_to_be_implemented_last/security_plan.md
```

## 22. API Architecture

Storefront API routes cover:

- authentication
- tours and tour options
- availability
- cart
- checkout and payments
- bookings
- profile
- reviews
- wishlist
- media and uploads
- homepage
- posts and blog
- taxonomy
- admin gateway operations
- feature flags and experiments
- health and cron endpoints

Super-admin API routes cover:

- health
- telemetry
- editor sessions
- reporting export
- bookings proxy operations
- users and access operations

API design expectations:

- Use stable success/error response shapes.
- Validate request payloads.
- Enforce access checks server-side.
- Log meaningful operational events.
- Avoid coupling public route behavior to admin-only assumptions.

## 23. Deployment Architecture

The platform is deployed through Docker and Coolify.

Storefront:

- Dockerfile uses multi-stage build.
- Runtime port is `3000`.
- Healthcheck calls `/api/health`.
- `public/uploads` is volume-mounted for uploaded assets.
- Prisma CLI is available in the runner for migration operations.

Super-admin:

- Dockerfile uses multi-stage build.
- Runtime port is `3002`.
- Healthcheck calls `/api/health`.
- Requires a storefront gateway URL through environment configuration.

The current VPS deployment details and operational notes live in:

```text
docs/info_and_explanation/INFOS.md
```

## 24. Environment Variables

Important storefront variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. Required. |
| `JWT_SECRET` | JWT signing secret. Required in production. |
| `NODE_ENV` | Runtime mode. |
| `NEXT_PUBLIC_BASE_URL` | Canonical public storefront URL. Required for SEO, email, auth cookies, and payment callbacks. |
| `NEXT_PUBLIC_SUPER_ADMIN_URL` | Public super-admin URL used by legacy storefront admin redirects. |
| `SUPER_ADMIN_ORIGIN` | Allowed origin for admin API CORS. |
| `IYZICO_API_KEY` | Iyzico API credential. |
| `IYZICO_SECRET_KEY` | Iyzico API secret. |
| `IYZICO_BASE_URL` | Iyzico API endpoint. |
| `RESEND_API_KEY` | Email provider credential. |
| `HCAPTCHA_SECRET_KEY` | hCaptcha server verification secret. |
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | hCaptcha browser site key. |
| `SENTRY_DSN` | Server/edge Sentry DSN. |
| `NEXT_PUBLIC_SENTRY_DSN` | Browser Sentry DSN. |

Important super-admin variables:

| Variable | Purpose |
| --- | --- |
| `SEALAND_ADMIN_GATEWAY_URL` | Preferred gateway URL to storefront/admin APIs. |
| `STOREFRONT_INTERNAL_URL` | Internal storefront URL fallback. |
| `NEXT_PUBLIC_STOREFRONT_URL` | Public storefront URL fallback. |
| `NEXT_PUBLIC_SUPER_ADMIN_ENV` | UI environment label. |
| `SUPER_ADMIN_SMOKE_EMAIL` | Smoke test login email. |
| `SUPER_ADMIN_SMOKE_PASSWORD` | Smoke test login password. |

Do not store real secret values in documentation.

## 25. Testing and Verification

Root verification:

```bash
npm run typecheck
npm run lint
npm run build
npm run test
```

Storefront:

```bash
cd apps/storefront
npm run typecheck
npm run lint
npm run build
npm run test
```

Super-admin:

```bash
cd apps/super-admin
npm run typecheck
npm run lint
npm run build
npm run test
npm run test:e2e
```

Shared packages:

```bash
cd packages/validation
npm run test
```

Testing strategy:

- Unit tests for pure business logic.
- Component and interaction tests for authoring workflows.
- E2E tests for checkout, admin, and critical customer journeys.
- Accessibility tests for admin and storefront workflows.
- Production smoke checks after deployment.

## 26. Known Risks and Active Gaps

Current high-priority risks:

- `NEXT_PUBLIC_BASE_URL` must be correct before SEO, payment, and email links are considered production-ready.
- Search Console setup is not complete until domain verification and sitemap submission are done.
- `robots.ts` and `sitemap.ts` need tightening before production indexing.
- Iyzico production requires callback hardening and merchant approval readiness.
- Uploads currently depend on local runtime persistence unless external storage is adopted.
- Super-admin and legacy storefront admin routes must continue converging to one operational home.
- Some role names and permissions still reflect legacy breadth and need careful cross-surface cleanup.
- Secrets and public keys in Docker/build configuration should be reviewed before production hardening.

## 27. Implementation Discipline

When changing product truth, always review:

- storefront rendering
- super-admin authoring
- shared package contracts
- database schema
- migrations
- tests

Definition of done:

- implementation works end to end
- super-admin and storefront stay aligned
- loading, empty, error, disabled, and failure states exist where relevant
- build, lint, typecheck, and affected tests are run where practical
- remaining work is reported honestly

## 28. Reference Documents

Core project docs:

- `AGENTS.md`
- `docs/codex-definition-of-done.md`
- `docs/codex-task-template.md`
- `docs/codex-ui-checklist.md`

Operational docs:

- `docs/info_and_explanation/INFOS.md`
- `docs/info_and_explanation/prisma-database-check-guide.md`

Implementation plans:

- `docs/plans_to_be_implemented_last/roadmap.md`
- `docs/plans_to_be_implemented_last/security_plan.md`
- `docs/plans_to_be_implemented_last/seo_plan.md`
- `docs/plans_to_be_implemented_last/cloudflare_plan.md`
- `docs/plans_to_be_implemented_last/iyzico_plan.md`
- `docs/plans_to_be_implemented_last/google_oauth_plan.md`

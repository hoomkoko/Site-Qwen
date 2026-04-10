# SEO & GEO Development Roadmap — SeaLand Trip

> **Last Updated:** April 4, 2026
> **Project:** sealand-next (Next.js 16.2.3 · React 19 · Tailwind CSS v4 · Prisma 7.5 · PostgreSQL 17)
> **Temporary Domain:** `https://sitesealandtrip.duckdns.org/` → **Target Domain:** `https://sealandtrip.com`
> **Infrastructure:** Docker (3-stage) · Coolify · Traefik (reverse proxy/SSL) · VPS Frankfurt · **No CDN** (Cloudflare planned for future)
> **Objective:** Google organic ranking + trusted source citation in generative AI engines such as Gemini / ChatGPT / Perplexity (GEO)

---

## TABLE OF CONTENTS

1. [Current State Analysis](#1--current-state-analysis)
2. [Technical SEO & Architecture Requirements](#2--technical-seo--architecture-requirements)
3. [Semantic Web & Structured Data (Schema.org)](#3--semantic-web--structured-data-schemaorg)
4. [On-Page SEO Standardization](#4--on-page-seo-standardization)
5. [GEO (Generative Engine Optimization) Strategies](#5--geo-generative-engine-optimization-strategies)
6. [Development Priorities (Sprint Checklist)](#6--development-priorities-sprint-checklist)
7. [Decisions & Notes](#7--decisions--notes)

---

## 1 — Current State Analysis

### 1.1 — Company Information

| Field | Value |
|-------|-------|
| Company Name | Sea & Land Tourism (SeaLand Trip) |
| TURSAB License No | **9362** |
| Year Founded | **1989** |
| Phone | **+90 543 926 63 70** |
| Address | Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A, 34112 Istanbul — Turkey |
| Google Maps | https://maps.app.goo.gl/YouNxna1RJ3mAyQ4A |
| Languages | Turkish, English, Russian, Spanish, French |
| Currencies | EUR, USD, TRY, GBP |
| Default Language | English (`en`) |

### 1.2 — Existing Positive Implementations

| Area | Status | File |
|------|--------|------|
| Root layout metadata (OG, Twitter, title, description) | ✅ Present | `src/app/layout.tsx` |
| TravelAgency + WebSite JSON-LD (root) | ✅ Present | `src/app/layout.tsx` |
| Tour detail: `generateMetadata` + canonical + TouristAttraction JSON-LD | ✅ Present | `src/app/tours/[id]/page.tsx` |
| Tour detail: Both ID and slug access works (dual lookup) | ✅ Present | `src/app/tours/[id]/page.tsx` |
| Blog detail: `generateMetadata` + BlogPosting JSON-LD | ✅ Present | `src/app/blog/[slug]/page.tsx` |
| Dynamic sitemap (tours, blog, categories, locations) | ✅ Present | `src/app/sitemap.ts` |
| robots.ts (admin/checkout/profile disallow) | ✅ Present | `src/app/robots.ts` |
| next/image AVIF + WebP support | ✅ Present | `next.config.ts` |
| Font display: swap (FCP protection) | ✅ Present | `src/app/layout.tsx` |
| HTTPS redirect + HSTS preload | ✅ Present | `next.config.ts` |
| Blog model SEO fields (metaDescription, focusKeyphrase, seoScore, readability, isCornerstone) | ✅ Present | `prisma/schema.prisma` |
| Tour model slug (unique, indexed) | ✅ Present | `prisma/schema.prisma` |
| Sentry client/server/edge monitoring | ✅ Present | `sentry.*.config.ts` |
| Standalone Docker output | ✅ Present | `next.config.ts` |
| ISR homepage (revalidate: 300) | ✅ Present | `src/app/page.tsx` |

### 1.3 — Identified Critical Gaps

| Gap | Impact | Priority |
|-----|--------|----------|
| Tour listing page (`/tours`) has no metadata export | Weak snippet in Google SERP | **Critical** |
| Blog listing page (`/blog`) has no metadata, client-side fetch | Bots cannot see blog content | **Critical** |
| About, Contact, FAQs pages use `'use client'` — no SSR | Indexing issues | **Critical** |
| FAQ page has no FAQPage JSON-LD | Rich snippet loss + GEO loss | **Critical** |
| `/tours/[id]` — no 301 redirect from ID to slug | Duplicate content risk | **Critical** |
| Google Search Console not set up, sitemap not submitted | No indexing tracking | **Critical** |
| No hreflang tags (5 languages exist but client-side switch) | International SEO zero | High |
| robots.ts missing `/api/`, `/login`, `/register` disallow | Crawl budget waste | High |
| Breadcrumb UI component exists but not used on pages | Missing structural meaning | High |
| Hero images missing `priority` attribute | LCP delay | High |
| No CDN — images served from origin | TTFB / LCP slowness | High |
| Domain hardcoded in ~15+ files — `NEXT_PUBLIC_BASE_URL` env var not used | Mass changes needed for domain migration | High |
| Old sslip.io domain remains as fallback in `email.ts` | Wrong link risk in emails | Medium |
| GalleryImage model lacks title/caption/description fields | Weak image SEO | Medium |
| Activities page is a "Coming Soon" placeholder — not functional | Empty page indexing risk | Low |

---

## 2 — Technical SEO & Architecture Requirements

### 2.1 — Domain Management

**Current state:** Temporary domain `https://sitesealandtrip.duckdns.org/` is in use. Target production domain will be `https://sealandtrip.com`.

```
CRITICAL ISSUES:

1. Domain hardcoded in ~15+ files: layout.tsx, sitemap.ts, robots.ts,
   tour/blog page.tsx files directly reference "https://sealandtrip.com".
   → All references must use process.env.NEXT_PUBLIC_BASE_URL.

2. email.ts fallback domain is the old sslip.io address — must be updated.

3. Steps for domain migration:
   a) DNS records (A/CNAME → VPS IP)
   b) Update domain definition in Coolify
   c) Traefik will auto-obtain Let's Encrypt SSL certificate
   d) 301 redirect from old domain (duckdns) to new domain
   e) Google Search Console verification with new domain
   f) sitemap.xml URLs auto-update via env var
```

### 2.2 — SSR / SSG / ISR Rendering Strategy

**Rule:** Every page exposed to search engines and LLM crawlers must return full HTML content in its initial HTTP response. Pages with the `'use client'` directive are only indexed if the bot executes JavaScript — this is not guaranteed.

#### Page-Level Rendering Matrix

| Route | Current | Target Strategy | Reason |
|-------|---------|----------------|--------|
| `/` (Homepage) | SSR (`revalidate: 300`) | ✅ Correct — ISR 5min is sufficient | Tours change frequently, full SSG not suitable |
| `/tours` | SSR (`force-dynamic`) | **Change to ISR `revalidate: 600`** | force-dynamic hits DB every request; unnecessary load |
| `/tours/[slug]` | SSR (generateMetadata) | SSR + **SSG prerender** popular tours via `generateStaticParams` | Popular tours should load instantly |
| `/blog` | ❌ Client-side fetch | **SSR (Server Component)** — data fetched server-side | Content invisible to bots |
| `/blog/[slug]` | SSR (generateMetadata) | SSR + **SSG prerender** published posts via `generateStaticParams` | Blog content rarely changes |
| `/about` | ❌ Client Component | **Static SSG** — build-time render | Static content, no DB dependency |
| `/contact` | ❌ Client Component | **Hybrid:** Static shell (SSG) + form client component | Non-form parts are static |
| `/faqs` | ❌ Client Component | **Static SSG** + accordion client component | FAQ data is static (hardcoded) — **decision: stays static** |
| `/activities` | ❌ Client Component ("Coming Soon") | **Static SSG** — placeholder content, no DB dependency | Data comes from DB but page is currently Coming Soon |

#### Engineering Implementation Rules

```
Rule 1: No public page file should have 'use client' at the top.
        Client interactivity must be separated as a child of the Server Component.

Rule 2: Pages using generateStaticParams() should keep dynamicParams = true
        to enable fallback: 'blocking' behavior.

Rule 3: All public page.tsx files fetching data should use import { prisma }
        to access the database directly — not call their own API routes.
        (Next.js Server Components run on the server; an extra HTTP hop is unnecessary.)

Rule 4: ISR revalidate values should be determined by business logic:
        - Tours: 600s (10min) — prices/slots may change
        - Blog: 3600s (1 hour) — rarely updated
        - Static pages: false (build-time, only updated on deploy)
```

#### `generateStaticParams` Implementation

```typescript
// src/app/tours/[slug]/page.tsx (after rename)
export async function generateStaticParams() {
  const tours = await prisma.tour.findMany({
    where: { status: 'ACTIVE' },
    select: { slug: true },
    orderBy: { rating: 'desc' },
    take: 50,
  });
  return tours.filter(t => t.slug).map((t) => ({ slug: t.slug! }));
}

// src/app/blog/[slug]/page.tsx
export async function generateStaticParams() {
  const posts = await prisma.post.findMany({
    where: { status: 'published' },
    select: { slug: true },
  });
  return posts.map((p) => ({ slug: p.slug }));
}
```

### 2.3 — `/tours/[id]` → `/tours/[slug]` URL Migration

> **Decision:** Migration will proceed. The current setup supports both ID and slug (`findFirst({ where: { OR: [{ id }, { slug: id }] } }}`)) but there is no ID → slug 301 redirect, creating duplicate content risk.

#### Migration Plan

```
Step 1: Verify all Tour records have a populated slug field.
        Auto-generate slugs for empty ones (using generateSEOSlug utility).

Step 2: Rename the route directory:
        src/app/tours/[id]/ → src/app/tours/[slug]/

Step 3: Update page.tsx to use slug-based lookup:
        prisma.tour.findUnique({ where: { slug: params.slug } })

Step 4: Add 301 redirect in middleware for old ID URLs:
        /tours/cm5x3k2j1... → /tours/bosphorus-sunset-cruise
        (CUID pattern detection: /^c[a-z0-9]{24,}$/)

Step 5: Update sitemap.ts to use slug-based URLs.

Step 6: Update admin panel and internal links to slug-based URLs.
```

```typescript
// src/middleware.ts (or add to existing proxy.ts)
// 301 redirect from old ID URLs to slug
import { NextResponse } from 'next/server';

const CUID_PATTERN = /^c[a-z0-9]{24,}$/;

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // /tours/[cuid] → /tours/[slug] redirect
  const tourIdMatch = path.match(/^\/tours\/(c[a-z0-9]{24,})$/);
  if (tourIdMatch) {
    const res = await fetch(`${request.nextUrl.origin}/api/tours/${tourIdMatch[1]}/slug`);
    if (res.ok) {
      const { slug } = await res.json();
      if (slug) {
        return NextResponse.redirect(
          new URL(`/tours/${slug}`, request.url),
          301
        );
      }
    }
  }
}
```

### 2.4 — Core Web Vitals Targets

| Metric | Target | Current Risk | Action |
|--------|--------|-------------|--------|
| **LCP** (Largest Contentful Paint) | < 2.5s | Hero images missing `priority`, no CDN, Material Symbols font loaded from CDN | `priority` attr, font preconnect, CDN in future |
| **INP** (Interaction to Next Paint) | < 200ms | GSAP + heavy client bundle | Dynamic import, code splitting |
| **CLS** (Cumulative Layout Shift) | < 0.1 | Missing width/height on images, font swap | Image dimension props, font-display hinting |

#### LCP Optimization Checklist

```tsx
// ✅ CORRECT: Every page's "above the fold" hero image
<Image
  src={hero.url}
  alt={hero.alt}
  width={1920}
  height={1080}
  priority                          // Injects <link rel="preload">
  sizes="100vw"                     // Critical for responsive srcset generation
  placeholder="blur"                // CLS elimination (requires blurDataURL)
  blurDataURL={hero.blurDataURL}    // Store at build-time or in DB
/>

// ❌ WRONG: No priority, no sizes
<Image src={hero.url} alt="" width={1920} height={1080} />
```

#### CLS Prevention Rules

```
Rule: Every <Image> component must have width + height.
      If fill is used, parent div must have aspect-ratio or fixed height.

Rule: Material Symbols font loaded from Google CDN has render-blocking potential.
      → Both icon sets (Material Symbols + Lucide React) will be kept.
      → Add preconnect hints for Material Symbols CDN:
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />

Rule: Skeleton/placeholder usage: Every async data block must have
      a same-sized skeleton to prevent layout shift during loading.
```

### 2.5 — robots.ts Configuration

```typescript
// src/app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/profile/',
          '/checkout/',
          '/api/',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/checkout/success',
          '/checkout/failure',
          '/_next/',
          '/404',
        ],
      },
      // Explicit access for AI crawlers (GEO strategy — Decision: full access granted)
      { userAgent: 'Google-Extended', allow: '/' },
      { userAgent: 'OAI-SearchBot', allow: '/' },
      { userAgent: 'PerplexityBot', allow: '/' },
      { userAgent: 'ClaudeBot', allow: '/' },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
```

> **GEO Decision:** Full access will be granted to AI crawlers. Goal: When users ask "Where to go in Istanbul?" or "best Bosphorus cruise recommendation", LLMs should cite SeaLand Trip as a source. This is a deliberate choice.

### 2.6 — sitemap.xml Improvements

**The existing sitemap.ts is already comprehensive.** Additions:

```typescript
// src/app/sitemap.ts — URLs will be slug-based (after /tours/[id] → /tours/[slug] migration)
// Pull baseUrl from env var:
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';

// Tour URLs are slug-based:
tours.map(t => ({
  url: `${baseUrl}/tours/${t.slug}`, // slug, not ID
  lastModified: t.updatedAt,
  changeFrequency: 'weekly' as const,
  priority: 0.8,
})),

// Sitemap Index (when tour count exceeds 5000)
// Not needed now — split when approaching 50k URL limit
```

### 2.7 — HTTP Header SEO Configuration

```typescript
// next.config.ts → Add to headers()
{
  source: '/:path*',
  headers: [
    // Existing security headers preserved, additionally:
    {
      key: 'X-Robots-Tag',
      value: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    },
  ],
},
// noindex for admin routes
{
  source: '/admin/:path*',
  headers: [
    { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  ],
},
```

### 2.8 — `trailingSlash` Configuration

**Current state:** `trailingSlash` is not defined in `next.config.ts` → Next.js defaults to `false`.

```typescript
// Add to next.config.ts — explicit declaration
const nextConfig = {
  trailingSlash: false,
  // ... existing config
};
```

> Explicitly defining `false` guarantees all URLs are served without trailing slashes. `/tours/` → `/tours` will 308 redirect. Canonical URLs will not include slashes.

---

## 3 — Semantic Web & Structured Data (Schema.org)

### 3.1 — JSON-LD Architecture Rule

**Rule:** Every JSON-LD block must be injected as `<script type="application/ld+json">` in the return value of the relevant `page.tsx` Server Component. It must NOT be placed inside client components. JSON-LD should be rendered page-by-page with page-specific data, not in a global layout.

```tsx
// ✅ CORRECT: Inside Server Component
export default async function TourDetailPage({ params }: Props) {
  const tour = await getTour(params.slug);
  const jsonLd = buildTourJsonLd(tour);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TourDetailClient tour={tour} />
    </>
  );
}

// ❌ WRONG: Injected via useEffect inside client component
```

### 3.2 — Page-Level JSON-LD Schemas

#### A) Root Layout — `TravelAgency` + `WebSite` (✅ Exists — Update Needed)

```typescript
// src/lib/schema/organization.ts
export function buildOrganizationSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${baseUrl}/#organization`,
    name: 'SeaLand Trip',
    legalName: 'Sea & Land Tourism',
    url: baseUrl,
    logo: {
      '@type': 'ImageObject',
      url: `${baseUrl}/logolar/sealandlogo.png`,
      width: 300,
      height: 100,
    },
    image: `${baseUrl}/images/og-home.jpg`,
    description: 'TURSAB licensed travel agency offering premium Bosphorus cruises, yacht charters, and luxury Istanbul tour experiences since 1989.',
    telephone: '+90 543 926 63 70',
    email: 'info@sealandtrip.com',
    foundingDate: '1989',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A',
      addressLocality: 'Istanbul',
      addressRegion: 'Istanbul',
      postalCode: '34112',
      addressCountry: 'TR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 41.0082,
      longitude: 28.9784,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
      opens: '09:00',
      closes: '21:00',
    },
    sameAs: [
      'https://www.instagram.com/sealandtrip',
      'https://www.tiktok.com/@sealandtrip',
    ],
    priceRange: '€€',
    currenciesAccepted: 'EUR, USD, TRY, GBP',
    paymentAccepted: 'Credit Card, Debit Card',
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'TURSAB License',
      identifier: '9362',
      recognizedBy: {
        '@type': 'Organization',
        name: 'TURSAB - Association of Turkish Travel Agencies',
        url: 'https://www.tursab.org.tr',
      },
    },
    knowsAbout: [
      'Bosphorus cruise tours',
      'Istanbul yacht charter',
      'Turkish night show',
      'Private boat tours Istanbul',
      'Luxury travel experiences Turkey',
    ],
  };
}

export function buildWebSiteSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${baseUrl}/#website`,
    name: 'SeaLand Trip',
    url: baseUrl,
    publisher: { '@id': `${baseUrl}/#organization` },
    inLanguage: ['en', 'tr', 'ru', 'es', 'fr'],
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/tours?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
```

#### B) Tour Detail Page — `TouristAttraction` + `Product` + `AggregateRating` + `Review` + `BreadcrumbList`

```typescript
// src/lib/schema/tour.ts
import type { Tour, Review } from '@prisma/client';

interface TourWithRelations extends Tour {
  reviews: Review[];
  category: { name: string } | null;
  location: { name: string } | null;
}

export function buildTourSchema(tour: TourWithRelations) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  const tourUrl = `${baseUrl}/tours/${tour.slug || tour.id}`;

  const avgRating = tour.reviews.length > 0
    ? tour.reviews.reduce((sum, r) => sum + r.rating, 0) / tour.reviews.length
    : null;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TouristAttraction',
        '@id': `${tourUrl}#attraction`,
        name: tour.title,
        description: tour.description,
        image: tour.mainImage,
        url: tourUrl,
        touristType: tour.category?.name || 'Leisure',
        isAccessibleForFree: false,
        publicAccess: true,
        address: {
          '@type': 'PostalAddress',
          addressLocality: tour.location?.name || 'Istanbul',
          addressCountry: 'TR',
        },
      },
      {
        '@type': 'Product',
        name: tour.title,
        description: tour.description,
        image: tour.mainImage,
        url: tourUrl,
        brand: { '@type': 'Brand', name: 'SeaLand Trip' },
        offers: {
          '@type': 'Offer',
          price: tour.price?.toString() || '0',
          priceCurrency: tour.currency || 'EUR',
          availability: 'https://schema.org/InStock',
          url: tourUrl,
          seller: { '@id': `${baseUrl}/#organization` },
          validFrom: new Date().toISOString().split('T')[0],
        },
        ...(avgRating && {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating.toFixed(1),
            reviewCount: tour.reviews.length,
            bestRating: 5,
            worstRating: 1,
          },
        }),
        ...(tour.reviews.length > 0 && {
          review: tour.reviews.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.authorName || 'Guest' },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: r.rating,
              bestRating: 5,
            },
            reviewBody: r.comment || '',
            datePublished: r.createdAt?.toISOString().split('T')[0],
          })),
        }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Tours', item: `${baseUrl}/tours` },
          ...(tour.category ? [{
            '@type': 'ListItem',
            position: 3,
            name: tour.category.name,
            item: `${baseUrl}/tours?category=${encodeURIComponent(tour.category.name)}`,
          }] : []),
          {
            '@type': 'ListItem',
            position: tour.category ? 4 : 3,
            name: tour.title,
          },
        ],
      },
    ],
  };
}
```

#### C) Tour Listing Page — `ItemList`

```typescript
// src/lib/schema/tourList.ts
export function buildTourListSchema(tours: { title: string; slug: string; id: string }[]) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Istanbul Tours & Experiences',
    description: 'Browse all available tours and experiences in Istanbul by SeaLand Trip.',
    numberOfItems: tours.length,
    itemListElement: tours.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.title,
      url: `${baseUrl}/tours/${t.slug || t.id}`,
    })),
  };
}
```

#### D) Blog Detail Page — `BlogPosting` (✅ Exists — To Be Enriched)

```typescript
// src/lib/schema/blogPost.ts
export function buildBlogPostSchema(post: {
  title: string;
  slug: string;
  metaDescription: string | null;
  content: string;
  image: string | null;
  publishedAt: Date | null;
  updatedAt: Date | null;
  categories?: { name: string }[];
}) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.title,
    image: post.image,
    url: `${baseUrl}/blog/${post.slug}`,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt?.toISOString(),
    author: {
      '@type': 'Organization',
      name: 'SeaLand Trip',
      url: baseUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'SeaLand Trip',
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/logolar/sealandlogo.png`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${baseUrl}/blog/${post.slug}`,
    },
    inLanguage: 'en',
    keywords: post.categories?.map(c => c.name).join(', '),
    articleSection: post.categories?.[0]?.name || 'Travel',
    wordCount: post.content?.split(/\s+/).length || 0,
  };
}
```

> **Decision:** Blog author will always be shown as "SeaLand Trip" (Organization), individual author names will not be used.

#### E) FAQ Page — `FAQPage` (NEW — Critical)

```typescript
// src/lib/schema/faq.ts
interface FAQItem {
  question: string;
  answer: string;
}

export function buildFAQSchema(items: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
```

> **Decision:** FAQ data will remain static (no admin panel management needed). The hardcoded `FAQ_DATA` array will continue to be used.

#### F) About Page — `AboutPage`

```typescript
// src/lib/schema/about.ts
export function buildAboutPageSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About SeaLand Trip',
    description: "Learn about SeaLand Trip, Istanbul's premier TURSAB-licensed travel agency (License #9362) for luxury Bosphorus cruises and yacht charters since 1989.",
    mainEntity: { '@id': `${baseUrl}/#organization` },
    url: `${baseUrl}/about`,
  };
}
```

#### G) Contact Page — `ContactPage` + `LocalBusiness`

```typescript
// src/lib/schema/contact.ts
export function buildContactPageSchema() {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact SeaLand Trip',
    url: `${baseUrl}/contact`,
    mainEntity: {
      '@type': 'LocalBusiness',
      '@id': `${baseUrl}/#organization`,
      name: 'SeaLand Trip',
      telephone: '+90 543 926 63 70',
      email: 'info@sealandtrip.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A',
        addressLocality: 'Istanbul',
        postalCode: '34112',
        addressCountry: 'TR',
      },
      hasMap: 'https://maps.app.goo.gl/YouNxna1RJ3mAyQ4A',
    },
  };
}
```

### 3.3 — Semantic HTML Tag Usage Rules

```
Rules to follow when writing components:

1. <article>  → Standalone content blocks: blog post, tour card, review card
2. <section>  → Thematic groupings: "Popular Tours", "Customer Reviews"
               Every <section> MUST have an <h2>-<h6> heading
3. <nav>      → Navigation blocks: header, footer, breadcrumb, pagination
4. <aside>    → Side content: sidebar filters, related tours, newsletter CTA
5. <main>     → Page main content: one per page, in layout.tsx
6. <header>   → Page/section header (site header + section headers)
7. <footer>   → Site footer + article footer (author, date info)
8. <figure>   → Images + caption: every <Image> should be in a <figure>
               Add a <figcaption> with image description
9. <time>     → All dates: <time dateTime="2026-04-04">April 4, 2026</time>
10. <address> → Physical/digital contact information on the Contact page
11. <mark>    → Matched terms in search results (tours search)
12. <dl>      → Tour details (duration, price, capacity — key-value pairs):
               <dt>Duration</dt><dd>3 hours</dd>
```

#### `<dl>` Usage Example for Tours

```tsx
<dl className="grid grid-cols-2 gap-4">
  <div>
    <dt className="text-sm text-muted-foreground">Duration</dt>
    <dd className="font-semibold">3 hours</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Price</dt>
    <dd className="font-semibold">€50 per person</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Max Group Size</dt>
    <dd className="font-semibold">12 people</dd>
  </div>
  <div>
    <dt className="text-sm text-muted-foreground">Languages</dt>
    <dd className="font-semibold">English, Turkish</dd>
  </div>
</dl>
```

---

## 4 — On-Page SEO Standardization

### 4.1 — Meta Tag Management System

#### Utility: Centralized Metadata Builder

```typescript
// src/lib/seo/metadata.ts
import type { Metadata } from 'next';

const SITE_NAME = 'SeaLand Trip';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://sealandtrip.com';
const DEFAULT_OG_IMAGE = `${BASE_URL}/images/og-home.jpg`;

interface SEOConfig {
  title: string;               // Page title (SITE_NAME auto-appended)
  description: string;         // 150-160 characters
  path: string;                // "/tours", "/blog/my-post"
  ogImage?: string;            // Custom OG image URL
  ogType?: 'website' | 'article';
  publishedTime?: string;      // ISO date for articles
  modifiedTime?: string;
  noindex?: boolean;           // For admin/private pages
  keywords?: string[];
}

export function buildMetadata(config: SEOConfig): Metadata {
  const fullTitle = `${config.title} | ${SITE_NAME}`;
  const canonicalUrl = `${BASE_URL}${config.path}`;

  return {
    title: fullTitle,
    description: config.description,
    ...(config.keywords && { keywords: config.keywords.join(', ') }),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: fullTitle,
      description: config.description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: config.ogType || 'website',
      images: [{ url: config.ogImage || DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
      locale: 'en_US',
      ...(config.publishedTime && { publishedTime: config.publishedTime }),
      ...(config.modifiedTime && { modifiedTime: config.modifiedTime }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: config.description,
      images: [config.ogImage || DEFAULT_OG_IMAGE],
    },
    ...(config.noindex && {
      robots: { index: false, follow: false },
    }),
  };
}
```

#### Usage Example

```typescript
// src/app/tours/page.tsx
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata = buildMetadata({
  title: 'All Tours — Istanbul Bosphorus Cruises & Yacht Charters',
  description: 'Explore Istanbul with premium Bosphorus cruise tours, sunset yacht experiences, and Turkish night shows. Book online with secure payment.',
  path: '/tours',
  keywords: ['Istanbul tours', 'Bosphorus cruise', 'yacht charter Istanbul', 'Turkish night show'],
});
```

### 4.2 — H1-H6 Heading Hierarchy Rules

```
MANDATORY RULES FOR EVERY PAGE:

1. Every page must have EXACTLY ONE <h1> — no more, no less.
   → The site name in layout.tsx is NOT an <h1>; it should be <span> or <p>.
   → <h1> is the main heading of the page content.

2. <h1> must contain the primary keyword.
   → /tours page: <h1>Istanbul Tours & Bosphorus Cruise Experiences</h1>
   → /tours/[slug]: <h1>{tour.title}</h1>
   → /blog/[slug]: <h1>{post.title}</h1>

3. Headings must not skip levels:
   ✅ h1 → h2 → h3 → h2 → h3
   ❌ h1 → h3 (h2 skipped)
   ❌ h1 → h4 (h2 and h3 skipped)

4. Heading tags must NOT be used for visual sizing purposes.
   → Visually large text: <p className="text-3xl font-bold"> (style with classes)
   → Heading tags: only for actual content hierarchy
```

#### Page-Level H1 Map

| Page | H1 Content | Keyword Strategy |
|------|-----------|-----------------|
| `/` (Homepage) | `Premium Istanbul Tours & Bosphorus Cruise Experiences` | Brand + primary keyword |
| `/tours` | `Explore All Istanbul Tours` | General tour search intent |
| `/tours/[slug]` | `{tour.title}` (dynamic) | Specific tour name (long-tail) |
| `/blog` | `SeaLand Trip Travel Blog` | Blog + brand |
| `/blog/[slug]` | `{post.title}` (dynamic) | Article target keyphrase |
| `/about` | `About SeaLand Trip — Istanbul Tour Operator Since 1989` | Brand + authority |
| `/contact` | `Contact SeaLand Trip` | Brand + contact intent |
| `/faqs` | `Frequently Asked Questions` | FAQ intent |
| `/activities` | `Istanbul Activities & Experiences` | Activity discovery intent |

### 4.3 — SEO-Friendly URL Structure

#### Slug Rules (Tours & Blog)

```typescript
// src/lib/seo/slugify.ts
export function generateSEOSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ş/g, 's')
    .replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}
```

#### URL Standards

```
✅ CORRECT URL structures:
/tours/bosphorus-sunset-cruise          → Slug-based, descriptive
/blog/best-istanbul-tours-2026          → Year + keyword
/tours?category=yacht-tours             → Filtering via query param, canonical is /tours

❌ WRONG URL structures:
/tours/cm5x3k2j100028yl606v93cds       → CUID (meaningless) — slug REQUIRED
/tours/123                              → Numeric ID — use slug
/tours/bosphorus_sunset_cruise          → Underscore — use hyphens
/tours/BOSPHORUS-SUNSET-CRUISE          → Uppercase — use lowercase
```

### 4.4 — Per-Page Metadata Definition Table

| Page | title | description (max 160 char) | canonical |
|-------|-------|---------------------------|-----------|
| `/` | `SeaLand Trip — Premium Istanbul Tours & Bosphorus Cruises` | `Book luxury Bosphorus cruises, sunset yacht tours, and Turkish night shows in Istanbul. TURSAB licensed (#9362), secure online booking since 1989.` | `https://sealandtrip.com` |
| `/tours` | `All Tours — Istanbul Bosphorus Cruises & Yacht Charters \| SeaLand Trip` | `Explore Istanbul with premium Bosphorus cruise tours, sunset yacht experiences, and Turkish night shows. Book online with secure payment.` | `https://sealandtrip.com/tours` |
| `/tours/[slug]` | `{tour.title} \| SeaLand Trip` | First 155 characters of `tour.description` | `https://sealandtrip.com/tours/{slug}` |
| `/blog` | `Travel Blog — Istanbul Travel Guide & Tips \| SeaLand Trip` | `Istanbul travel guide, Bosphorus cruise tips, and SeaLand Trip experience stories. Plan your perfect Istanbul trip.` | `https://sealandtrip.com/blog` |
| `/blog/[slug]` | `{post.title} \| SeaLand Trip Blog` | `post.metaDescription` | `https://sealandtrip.com/blog/{slug}` |
| `/about` | `About Us — Istanbul Tour Operator Since 1989 \| SeaLand Trip` | `SeaLand Trip: TURSAB-licensed travel agency (#9362) offering premium Bosphorus cruises, yacht charters, and Istanbul experiences since 1989.` | `https://sealandtrip.com/about` |
| `/contact` | `Contact Us \| SeaLand Trip` | `Get in touch with SeaLand Trip for tour bookings, group inquiries, and custom Istanbul experiences. Call +90 543 926 63 70.` | `https://sealandtrip.com/contact` |
| `/faqs` | `Frequently Asked Questions \| SeaLand Trip` | `Find answers about booking, cancellation, payment methods, tour details, group discounts, and more at SeaLand Trip.` | `https://sealandtrip.com/faqs` |
| `/activities` | `Istanbul Activities & Experiences \| SeaLand Trip` | `Discover unique Istanbul activities: Bosphorus dinner cruises, private yacht charters, Turkish bath experiences, and cultural tours.` | `https://sealandtrip.com/activities` |

---

## 5 — GEO (Generative Engine Optimization) Strategies

> **What is GEO?** Optimization strategies for getting your content used as a source and cited in responses by LLM-based search engines like Gemini, ChatGPT, and Perplexity. Unlike traditional SEO, the GEO target is "citation" rather than "ranking".

> **Target Scenario:** When a user asks ChatGPT "Where to go in Istanbul?" or asks Gemini "best Bosphorus cruise recommendation", SeaLand Trip should be cited as a source in the LLM response.

### 5.1 — LLM Content Consumption Principles

```
LLMs consume content differently from traditional web crawlers:

1. CONTEXTUAL MEANING: Instead of keyword density, they look for 
   sentence-level semantic clarity. 
   "This tour takes 3 hours" > "3-hour tour experience"

2. AUTHORITY SIGNALS: License numbers, certifications, "TURSAB #9362" 
   and similar verifiable credentials increase LLM trust score.

3. STRUCTURED DATA: JSON-LD, FAQ schema, definition lists (<dl>) 
   make it easier for LLMs to extract information.

4. DIRECT ANSWERS: When LLMs look for answers to "what's the best 
   Bosphorus tour?", they prefer pages that give a clear answer 
   in the first paragraph.

5. FRESH CONTENT: Date information like dateModified, lastReviewed 
   is used by LLMs for freshness evaluation.
```

### 5.2 — FAQ Component: LLM-Friendly Design

#### FAQ Component Architecture

```tsx
// src/components/seo/FAQSection.tsx
import { buildFAQSchema } from '@/lib/schema/faq';

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQSectionProps {
  items: FAQItem[];
  heading?: string;
  headingLevel?: 2 | 3;
}

export function FAQSection({ 
  items, 
  heading = 'Frequently Asked Questions', 
  headingLevel = 2 
}: FAQSectionProps) {
  const HeadingTag = `h${headingLevel}` as keyof JSX.IntrinsicElements;
  const jsonLd = buildFAQSchema(items);

  return (
    <section aria-labelledby="faq-heading" itemScope itemType="https://schema.org/FAQPage">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeadingTag id="faq-heading">{heading}</HeadingTag>

      {items.map((item, index) => (
        <details
          key={index}
          itemScope
          itemProp="mainEntity"
          itemType="https://schema.org/Question"
          open={index < 3}
        >
          <summary itemProp="name">{item.question}</summary>
          <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
            <div itemProp="text">
              <p>{item.answer}</p>
            </div>
          </div>
        </details>
      ))}
    </section>
  );
}
```

> **Critical Note:** `open={index < 3}` — The HTML `<details>` element is closed by default. Some LLM crawlers cannot read closed `<details>` content. Keeping the first 3 FAQs open is best practice for both user experience and LLM accessibility.

#### Per-Page FAQ Strategy

| Page | FAQ Source | Example Questions |
|------|-----------|-------------------|
| `/faqs` (Main FAQ) | General site questions (static, hardcoded) | Payment methods, cancellation policy, safety |
| `/tours/[slug]` | Tour-specific questions | "How long is this tour?", "Can children participate?" |
| `/blog/[slug]` | Mini FAQ at end of article | 2-3 questions related to article topic |
| `/about` | Company questions | "Is it TURSAB licensed?", "Has it been operating since 1989?" |
| `/contact` | Contact questions | "What are the working hours?", "How to reach in emergencies?" |

### 5.3 — Direct Answer Designs (Answer Box Pattern)

#### Tour Detail Page — Summary Block

```tsx
// At the top of the tour detail page, right after the hero image
<section aria-label="Tour Summary">
  <p className="text-lg leading-relaxed">
    The <strong>{tour.title}</strong> is a {tour.duration}-hour {tour.category?.name?.toLowerCase()} 
    experience departing from {tour.departurePoint || 'Istanbul'}, offered by SeaLand Trip, 
    a TURSAB-licensed travel agency (License #9362) operating since 1989. 
    Prices start from <strong>€{tour.price}</strong> per person.
  </p>

  <dl className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
    <div><dt>Duration</dt><dd>{tour.duration} hours</dd></div>
    <div><dt>Price</dt><dd>From €{tour.price}/person</dd></div>
    <div><dt>Group Size</dt><dd>Max {tour.maxGroupSize} people</dd></div>
    <div><dt>Rating</dt><dd>{tour.rating}/5 ({tour.reviewCount} reviews)</dd></div>
  </dl>
</section>
```

#### Blog Posts — TL;DR Pattern

```tsx
// At the beginning of every blog post, a 2-3 sentence content summary
<aside className="bg-muted p-4 rounded-lg mb-8" role="note" aria-label="Article Summary">
  <p className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Key Takeaway</p>
  <p className="mt-1">
    {post.metaDescription || post.excerpt}
  </p>
</aside>
```

### 5.4 — Contextual Language and Authority Signals

```
CONTENT WRITING RULES FOR GEO:

1. AUTHORITY SENTENCES: At least one verifiable authority reference per page:
   → "SeaLand Trip is a TURSAB (Association of Turkish Travel Agencies)
      licensed tour operator (License No: #9362), serving in Istanbul
      since 1989."
   → "This tour operates on Maritime Chamber-certified vessels
      covering the 30km Bosphorus Strait route."

2. SPECIFIC DATA: Specific data instead of round numbers:
   ❌ "Hundreds of happy customers"
   ✅ "We've hosted 3,247 guests since 2024"
   ❌ "We've been operating for a long time"  
   ✅ "We've been providing tour services in Istanbul since 1989"

3. COMPARATIVE STATEMENTS:
   → "Unlike standard group tours, our sunset cruise is limited to 
      12 guests for a more intimate experience."

4. SOURCE REFERENCES: Links to trustworthy external sources in blog posts:
   → Istanbul official tourism site
   → Official TURSAB website (tursab.org.tr)
   → TripAdvisor/Google profile links
   
5. LAST UPDATED DATE: Visible "Last updated" information on every page:
   → <time dateTime="2026-04-04">Last updated: April 4, 2026</time>
```

### 5.5 — llms.txt File

```typescript
// src/app/llms.txt/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  const content = `# SeaLand Trip

> SeaLand Trip is a TURSAB-licensed (License #9362) travel agency based in Istanbul, Turkey,
> offering premium Bosphorus cruises, yacht charters, Turkish night shows,
> and exclusive Istanbul tour experiences since 1989.

## About
- Official website: https://sealandtrip.com
- TURSAB License: #9362
- Founded: 1989
- Location: Hobyar, Ankara Caddesi, Cağaloğlu Ykş. NO: 19/A, 34112 Istanbul, Turkey
- Phone: +90 543 926 63 70
- Languages: English, Turkish, Russian, Spanish, French
- Currencies: EUR, USD, TRY, GBP

## Core Services
- Bosphorus Cruise Tours (sunset, dinner, private)
- Yacht & Boat Charters
- Turkish Night Shows
- Cultural Istanbul Tours
- Group & Corporate Packages

## Key Pages
- Tours: https://sealandtrip.com/tours
- Blog: https://sealandtrip.com/blog
- About: https://sealandtrip.com/about
- Contact: https://sealandtrip.com/contact
- FAQs: https://sealandtrip.com/faqs

## Structured Data
All pages include Schema.org JSON-LD structured data.
Tour pages include Product + TouristAttraction + AggregateRating schemas.
Blog posts include BlogPosting schema with datePublished and dateModified.
FAQ page includes FAQPage schema.

## Content Policies
Content is original and regularly updated.
`;

  return new NextResponse(content, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
```

### 5.6 — GEO Optimization for Tour Detail Pages

```
Tour detail pages are the most valuable pages from a GEO perspective. 
When a user asks "best Bosphorus dinner cruise in Istanbul", for the 
LLM to cite your page:

1. Tour name + location in H1: "Bosphorus Dinner Cruise — Istanbul Evening Tour"

2. Summarize everything in the first paragraph (5W1H):
   "The Bosphorus Dinner Cruise is a [WHAT] 3-hour evening cruise [WHEN] 
    departing daily at 7:30 PM from [WHERE] Kabataş pier in Istanbul. 
    The cruise includes [INCLUDES] a full Turkish dinner, live music, 
    and belly dance show. [HOW MUCH] Prices start at €65 per person. 
    [WHO] Operated by SeaLand Trip (TURSAB #9362), serving since 1989."

3. "What's Included" and "What's NOT Included" sections in separate <section>s:
   → LLMs use this information when making comparisons

4. "Tour Highlights" — short bullet points:
   → "Pass under the iconic July 15 Martyrs Bridge"
   → "See the Dolmabahçe Palace illuminated at night"
   → LLMs quote these as bullet points in their responses

5. Tour-specific FAQ (at least 3 questions):
   → "Is dinner included in the Bosphorus cruise price?"
   → "Can children join the evening cruise?"  
   → "What happens if the cruise is cancelled due to weather?"
```

---

## 6 — Development Priorities (Sprint Checklist)

### SPRINT A — Core Infrastructure (Start First)

> Every item in this sprint forms the foundation for all other SEO/GEO work.

- [ ] **A.1** Centralize domain references — replace all hardcoded `sealandtrip.com` references with `process.env.NEXT_PUBLIC_BASE_URL` (~15+ files). Update the old sslip.io fallback in `email.ts`.
- [ ] **A.2** `src/lib/seo/metadata.ts` — Create centralized metadata builder utility (See 4.1)
- [ ] **A.3** `src/lib/schema/` directory — Create modular JSON-LD builder files:
  - `organization.ts` (TravelAgency + WebSite)
  - `tour.ts` (Product + TouristAttraction + AggregateRating + BreadcrumbList)
  - `tourList.ts` (ItemList)
  - `blogPost.ts` (BlogPosting)
  - `faq.ts` (FAQPage)
  - `about.ts` (AboutPage)
  - `contact.ts` (ContactPage)
- [ ] **A.4** Convert blog listing page (`/blog`) to SSR — remove `'use client'`, server-side data fetch, add metadata
- [ ] **A.5** Add metadata + `ItemList` JSON-LD to tour listing page (`/tours`)
- [ ] **A.6** Convert About, Contact, FAQs pages to SSR/SSG — add metadata to each
- [ ] **A.7** Add `FAQPage` JSON-LD + `FAQSection` component to FAQ page (GEO critical)
- [ ] **A.8** Update robots.ts — disallow `/api/`, `/login`, `/register`, auth pages + add AI bot permissions
- [ ] **A.9** Create `llms.txt` route (GEO)
- [ ] **A.10** Add canonical URLs to all public pages (via metadata utility)
- [ ] **A.11** Explicitly declare `trailingSlash: false` in `next.config.ts`
- [ ] **A.12** Add noindex to Activities page (Coming Soon — until content is ready)

### SPRINT B — Rich Snippets & Structured Data

> Start after Sprint A is complete. Rich snippet infrastructure to improve visibility in Google and LLM search results.

- [ ] **B.1** Add breadcrumb UI to all public pages + `BreadcrumbList` JSON-LD
- [ ] **B.2** Enrich tour detail page JSON-LD: add `Product` + `Offer` + `Review` schema (See 3.2.B)
- [ ] **B.3** Add `wordCount`, `dateModified`, `articleSection` to blog detail `BlogPosting` schema
- [ ] **B.4** Add inline FAQ (`FAQSection` component) to tour detail pages — 3-5 questions per tour
- [ ] **B.5** Add `LocalBusiness` JSON-LD to Contact page (real address + Google Maps link)
- [ ] **B.6** Add `AboutPage` + `Organization` JSON-LD to About page (TURSAB #9362, founded 1989)
- [ ] **B.7** Semantic HTML refactoring: standardize `<article>`, `<section>`, `<dl>`, `<figure>`, `<time>` usage

### SPRINT C — Performance & Core Web Vitals

> Can be done in parallel with or after Sprint A and B.

- [ ] **C.1** Add `priority` + responsive `sizes` attributes to hero images
- [ ] **C.2** Add `width` + `height` or `fill` + parent `aspect-ratio` to all `<Image>` components (CLS)
- [ ] **C.3** Add `preconnect` hints for Material Symbols CDN font (font stays, used alongside Lucide)
- [ ] **C.4** Lazy-load admin pages with `next/dynamic` (remove from public bundle)
- [ ] **C.5** Make GSAP + Leaflet components `dynamic(() => import(...), { ssr: false })`
- [ ] **C.6** Blog/tour image alt text — fill empty alt texts with fallback chain + make mandatory in admin
- [ ] **C.7** SSG prerender popular tours and published blog posts via `generateStaticParams`

### SPRINT D — Image SEO (Admin Panel Update)

> Enriching the GalleryImage model — improving ranking in image search results.

- [ ] **D.1** Add GalleryImage fields to Prisma schema: `title`, `caption`, `description`, `keywords` + migration
- [ ] **D.2** Add new SEO fields to admin Gallery edit modal
- [ ] **D.3** Update API endpoint (PUT `/api/gallery/[id]`)
- [ ] **D.4** Convert frontend images to `<figure>` + `<figcaption>` pattern
- [ ] **D.5** Write a script to detect and fix empty alt texts

### SPRINT E — URL Migration & Advanced

> Tasks requiring architectural changes.

- [ ] **E.1** `/tours/[id]` → `/tours/[slug]` URL migration (See 2.3 — 6-step plan)
  - [ ] Verify all Tour records have slug populated + auto-generate empty slugs
  - [ ] Rename route directory
  - [ ] Add 301 redirect in middleware for old ID URLs
  - [ ] Update sitemap to slug-based URLs
- [ ] **E.2** Set up Google Search Console + submit sitemap + site verification
- [ ] **E.3** Add hreflang tags (partial solution maintaining current client-side i18n structure)
- [ ] **E.4** Sentry Web Vitals dashboard — monitor CLS/LCP/INP metrics
- [ ] **E.5** Run bundle analyzer: `ANALYZE=true npm run build`
- [ ] **E.6** Future: Set up CDN (Cloudflare free tier) — for images and static assets
- [ ] **E.7** Future: i18n URL routing (`/[lang]/tours`) — middleware + layout refactoring

---

## 7 — Decisions & Notes

> All questions have been answered and integrated into the plan.

### Resolved Decisions

| # | Topic | Decision | Impact |
|---|-------|---------|--------|
| 1 | **Domain** | Temp: `sitesealandtrip.duckdns.org`, target: `sealandtrip.com`. No CDN, Cloudflare planned for future. | All hardcoded domains to be moved to env var (Sprint A.1) |
| 2 | **TURSAB & Founding** | License No: **9362**, Founded: **1989** | Written into JSON-LD, about, llms.txt, and authority signals |
| 3 | **Contact Info** | Phone: **+90 543 926 63 70**, Address: Hobyar, Ankara Cad., Cağaloğlu Ykş. 19/A, 34112 Istanbul. Maps: `goo.gl/YouNxna1RJ3mAyQ4A` | Integrated into all schemas and metadata |
| 4 | **URL Structure** | `/tours/[id]` → `/tours/[slug]` migration **will be done**. Old ID URLs will be 301 redirected. | Planned in Sprint E.1 (6-step migration) |
| 5 | **i18n** | 5 languages: en/tr/ru/es/fr (no German). Default: **en**. Client-side switch (localStorage). No URL routing. | hreflang partial fix in Sprint E.3, full i18n URL in Sprint E.7 (future) |
| 6 | **Activities** | Data comes from DB but page is Coming Soon placeholder. **SSG + noindex** (until ready). | noindex to be added in Sprint A.12 |
| 7 | **FAQ Management** | Stays static (no admin panel management needed) | Hardcoded `FAQ_DATA` array preserved |
| 8 | **Blog Author** | Always shown as **"SeaLand Trip"** (Organization) | BlogPosting schema author: Organization |
| 9 | **Material Symbols** | **Will not be removed** — both icon sets used together | preconnect addition in Sprint C.3 |
| 10 | **AI Crawler Policy** | **Full access** — all AI bots permitted. Goal: be cited in LLM search results. | robots.ts AI bot permissions (Sprint A.8), llms.txt (Sprint A.9) |
| 11 | **OG Image** | Dynamic OG image API route **not wanted** | Removed from plan |
| 12 | **Google Search Console** | **Not set up** — sitemap not submitted | To be set up in Sprint E.2 |

### Technical Notes (From Project Analysis)

```
1. Domain hardcoding: ~15+ files directly reference "sealandtrip.com"
   (layout.tsx, sitemap.ts, robots.ts, tour/blog pages). 
   Old sslip.io fallback remains in email.ts.

2. i18n architecture: Fully client-side (I18nContext + localStorage).
   translate() function in src/lib/i18n.ts and 
   src/locales/{en,tr,ru,es,fr}.json files.
   No middleware.ts — no server-side locale routing.

3. Tour lookup: prisma.tour.findFirst({ where: { OR: [{ id }, { slug: id }] } })
   Both ID and slug work but there's no ID→slug 301 redirect = duplicate content.

4. Activities page: src/app/activities/page.tsx — "Coming Soon" placeholder,
   no DB fetch, only a redirect link to /tours.

5. Infrastructure: Docker → Coolify → Traefik (SSL/reverse proxy) → Next.js container.
   No CDN layer — all images served from origin VPS (Frankfurt).
```

---

> **This is a living roadmap document.** Sprint items will be marked ✅ as they are completed.

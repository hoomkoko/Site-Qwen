# SeaLand Technical SEO and GEO Implementation Plan

## Purpose

This plan upgrades SeaLand Trip's storefront SEO from a partial implementation into a production-ready, observable, and maintainable search foundation.

The goal is not to add decorative metadata. The goal is to make every indexable page crawlable, canonical, useful to search engines, and aligned with the real SeaLand storefront.

## Scope

Affected surface:

- `apps/storefront`
- Storefront runtime configuration
- Public content routes
- Public metadata, canonical URLs, structured data, redirects, robots output, and sitemap output

Out of scope:

- Super-admin IA changes unless they are required to manage storefront content accurately
- Paid search campaigns
- Content writing at scale
- Full internationalized URL routing unless explicitly scheduled later

## Current Repo Baseline

The project already has important foundations:

- `apps/storefront/src/app/layout.tsx` defines global metadata, Open Graph data, and organization-level JSON-LD.
- `apps/storefront/src/app/robots.ts` generates `/robots.txt`.
- `apps/storefront/src/app/sitemap.ts` generates `/sitemap.xml`.
- Tour detail pages define dynamic metadata and canonical URLs.
- Blog detail pages define dynamic metadata and canonical URLs.
- Legacy redirects exist in `apps/storefront/next.config.ts` for several old paths.

Known gaps from repo inspection:

- `NEXT_PUBLIC_BASE_URL` is not defined in local `.env` files, so SEO outputs fall back to `https://sitesealandtrip.duckdns.org`.
- Google Search Console verification is not represented in code or documented as completed.
- `robots.ts` misses several private or low-value routes and may not block exact paths without trailing slashes.
- `sitemap.ts` includes all tours without filtering to active tours.
- `sitemap.ts` builds category and location URLs from names while the tours page expects slugs.
- Query-string filter URLs are included in the sitemap even though they are not clearly canonical landing pages.
- `/tours/[id]` metadata can resolve inactive or draft tours while the page body only renders active tours.
- Several public routes are client-side only or placeholder pages, which weakens index quality.
- Some public pages do not define page-specific metadata.
- There is no unified SEO route registry, base URL helper, or crawl policy helper.

## SEO Principles

- Only index pages that are useful, canonical, public, and stable.
- Keep admin, account, checkout, auth, preview, and API routes out of crawl paths.
- Use one canonical production domain everywhere.
- Never mix gross draft content into public search outputs.
- Prefer stable slug URLs over ID URLs.
- Avoid query-string URLs in the sitemap unless they are intentionally indexable landing pages.
- Keep structured data truthful and backed by visible page content.
- Make monitoring part of the launch, not an afterthought.

## Architecture Decisions

### Base URL

Create one helper for public origin resolution.

Recommended target:

```ts
// apps/storefront/src/lib/site-url.ts
export function getPublicBaseUrl() {
  return (process.env.NEXT_PUBLIC_BASE_URL || 'https://sitesealandtrip.duckdns.org').replace(/\/$/, '');
}
```

Use this helper in:

- `layout.tsx`
- `robots.ts`
- `sitemap.ts`
- tour metadata
- blog metadata
- payment/email callbacks where public links are generated

Production must define:

```env
NEXT_PUBLIC_BASE_URL=https://sealandtrip.com
```

Use the real production domain when it is ready.

### Canonical URL Rules

- Home: `/`
- Tours listing: `/tours`
- Tour detail: `/tours/[slug]`
- Blog listing: `/blog`
- Blog detail: `/blog/[slug]`
- Static public pages: stable kebab-case route
- Filter pages: no sitemap entry until converted into real landing pages with canonical metadata
- Internal user flows: noindex and not in sitemap

### Indexability Policy

Indexable:

- home
- tours listing
- active tour detail pages
- published blog listing and posts
- about
- contact
- FAQ
- legal pages when useful
- intentionally launched category or destination landing pages

Noindex or excluded:

- admin
- profile
- cart
- checkout
- login
- register
- forgot password
- reset password
- wishlist
- preview pages
- API routes
- upload-serving routes
- placeholder pages such as hotels, rental cars, or activities until they contain real content

## Implementation Phases

### Phase 0 - Source Integrity and Configuration

Tasks:

- Add a central public base URL helper.
- Replace duplicated fallback base URL logic with the helper.
- Add `NEXT_PUBLIC_BASE_URL` to deployment documentation and example environment docs.
- Decide the final canonical domain before Search Console submission.
- Confirm whether `sitesealandtrip.duckdns.org` should 301 redirect to the final domain.

Acceptance:

- All SEO outputs use the same origin.
- Local development can still run with localhost or the DuckDNS fallback.
- Production uses one canonical public domain.

### Phase 1 - Robots Policy

Tasks:

- Implement the dedicated `robots_txt_plan.md`.
- Block exact private paths and nested paths.
- Keep public routes crawlable.
- Include the sitemap URL.
- Add route-level metadata `robots: { index: false, follow: false }` for pages that should not appear in search.

Acceptance:

- `/robots.txt` is valid.
- Private and transactional routes are excluded.
- Public storefront routes remain crawlable.

### Phase 2 - Sitemap Policy

Tasks:

- Implement the dedicated `sitemap_plan.md`.
- Filter tours to active public tours only.
- Filter posts to published public posts only.
- Remove query-string filter URLs unless converted into real landing pages.
- Use slugs instead of display names for taxonomy URLs.
- Add graceful failure handling so a database issue does not break the whole sitemap response.

Acceptance:

- `/sitemap.xml` contains only canonical, indexable, 200-status URLs.
- No draft, inactive, private, preview, checkout, profile, or auth routes appear.
- Sitemap URLs match page canonical URLs.

### Phase 3 - Google Search Console

Tasks:

- Implement the dedicated `google_search_console_plan.md`.
- Create or confirm the domain property.
- Verify ownership via DNS.
- Submit `/sitemap.xml`.
- Inspect priority URLs.
- Monitor coverage, redirects, crawl stats, and enhancements after deploy.

Acceptance:

- Search Console property is verified.
- Sitemap is submitted and successfully fetched.
- Priority pages are inspected and eligible for indexing.

### Phase 4 - URL Canonicalization and Redirects

Tasks:

- Redirect ID-based tour URLs to slug-based URLs when a slug exists.
- Keep `/st_tour/[slug]` legacy redirects working.
- Confirm no sitemap, canonical, JSON-LD, or internal links emit old URL shapes.
- Add tests for legacy redirect behavior.

Acceptance:

- One canonical URL exists per tour.
- Legacy URLs return 301 to canonical destinations.
- Search Console can show redirects without duplicate content risk.

### Phase 5 - Metadata and Structured Data

Tasks:

- Add page-specific metadata for high-value static routes.
- Add canonical metadata to listing pages.
- Improve tour JSON-LD to use accurate schema for products/offers where applicable.
- Add `BreadcrumbList` for tour and blog detail pages.
- Add `FAQPage` structured data only where visible FAQ content exists.
- Add `ItemList` structured data to listing pages when the listed items are server-rendered.

Acceptance:

- Each indexable route has a clear title, description, canonical URL, and appropriate Open Graph data.
- Structured data validates in Google's Rich Results Test where relevant.
- Structured data content matches visible page content.

### Phase 6 - Content Rendering and Placeholder Cleanup

Tasks:

- Convert important public pages from client-only rendering to SSR/ISR where practical.
- Convert the blog listing to server-rendered content or explicitly accept reduced SEO value.
- Add `noindex` to placeholder pages until they contain real operational storefront content.
- Review internal links to avoid sending users and crawlers to low-value pages.

Acceptance:

- Search engines can see meaningful HTML on important public routes.
- Placeholder pages are not competing with real storefront pages.

### Phase 7 - Performance and GEO

Tasks:

- Review hero image priority, image sizes, and LCP candidates.
- Add concise answer-style content blocks where useful.
- Add FAQ content that answers real buyer questions.
- Add or maintain `llms.txt` only if the team commits to keeping it accurate.
- Monitor Core Web Vitals in production.

Acceptance:

- LCP, CLS, and INP are monitored.
- Tour pages expose direct, factual answers for search and AI retrieval.
- GEO improvements do not invent unsupported claims.

## Verification Plan

Run where practical:

```bash
npm run typecheck
npm run lint
npm run build
```

Manual checks:

- Open `/robots.txt`.
- Open `/sitemap.xml`.
- Inspect generated metadata for home, `/tours`, a tour detail page, `/blog`, a blog detail page, FAQ, about, and contact pages.
- Validate structured data using Google's testing tools.
- Use Search Console URL Inspection after deployment.

Automated checks to add:

- Unit tests for base URL helper.
- Unit tests for sitemap filtering.
- Unit tests for robots route policy.
- Redirect tests for legacy and ID-based tour URLs.
- E2E smoke test for public metadata on critical pages.

## Rollback

Code rollback:

- Revert SEO helper, robots, sitemap, metadata, or redirect changes as a normal deploy rollback.

Search Console rollback:

- Do not remove the property.
- Submit the corrected sitemap after code rollback.
- Use URL Inspection to verify the corrected canonical state.

## Done Criteria

- Production origin is stable and configured.
- `robots.txt` is valid and intentional.
- `sitemap.xml` contains only canonical indexable URLs.
- Search Console is verified and the sitemap is submitted.
- No known draft or private content is exposed to search.
- Critical public pages have useful metadata and canonical URLs.
- Verification commands and manual checks are recorded in the implementation report.

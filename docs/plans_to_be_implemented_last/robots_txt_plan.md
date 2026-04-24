# Robots.txt Improvement Plan

## Purpose

Make SeaLand Trip's `/robots.txt` output explicit, safe, and aligned with the public storefront's real indexability policy.

The robots file should help crawlers spend time on useful storefront pages while avoiding private, transactional, preview, and API routes.

## Scope

Affected file:

- `apps/storefront/src/app/robots.ts`

Related work:

- route-level `noindex` metadata
- sitemap output
- Google Search Console validation

## Current Baseline

Current implementation:

- Allows all crawlers by default.
- Disallows `/admin/`, `/profile/`, and `/checkout/`.
- Adds the sitemap URL from `NEXT_PUBLIC_BASE_URL` or a DuckDNS fallback.

Known gaps:

- Exact paths like `/admin`, `/profile`, and `/checkout` may not be covered by trailing-slash-only rules.
- Auth, cart, wishlist, reset, preview, API, and upload-serving routes are not explicitly addressed.
- Placeholder public pages need a noindex decision outside robots.
- There is no test coverage for the generated robots policy.

## Robots Policy

Allow:

- `/`
- `/tours`
- `/tours/*`
- `/blog`
- `/blog/*`
- `/about-us`
- `/contact-us`
- `/faq`
- legal pages

Disallow:

- `/admin`
- `/admin/`
- `/api/`
- `/profile`
- `/profile/`
- `/cart`
- `/cart/`
- `/checkout`
- `/checkout/`
- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`
- `/wishlist`
- `/preview/`
- `/uploads/` if raw upload browsing should not be crawled
- internal asset repair or upload-serving endpoints

Important distinction:

- Robots blocks crawling.
- Metadata `noindex` controls indexing when Google can crawl the page.
- For pages that users can open but should not appear in search, prefer route-level `noindex` as well.

## Implementation Tasks

### Task 1 - Centralize Base URL

Use the shared public base URL helper from `seo_plan.md`.

Acceptance:

- `robots.ts` no longer duplicates base URL fallback logic.

### Task 2 - Expand Rules

Update `robots.ts` to use explicit exact and nested disallow paths.

Recommended shape:

```ts
disallow: [
  '/admin',
  '/admin/',
  '/api/',
  '/profile',
  '/profile/',
  '/cart',
  '/cart/',
  '/checkout',
  '/checkout/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/wishlist',
  '/preview/',
]
```

Acceptance:

- Private and transactional routes are explicitly excluded.
- Public tours and blog routes remain allowed.

### Task 3 - Add Route-Level Noindex

Add metadata noindex to pages that should not appear in search:

- login
- register if present
- forgot password
- reset password
- profile
- cart
- checkout
- wishlist
- preview pages
- placeholder pages until they become real content

Acceptance:

- Pages that should not be indexed emit `noindex`.

### Task 4 - AI Crawler Decision

Document the policy before adding bot-specific rules.

Recommended V1:

- Do not block major AI crawlers globally.
- Keep private and transactional paths blocked for all user agents.
- Revisit after analytics and legal review.

Acceptance:

- Robots policy is simple and intentional.

## Verification

Local or deployed checks:

```bash
curl https://sealandtrip.com/robots.txt
```

Expected:

- status `200`
- `User-agent: *`
- public routes not blocked
- private routes blocked
- `Sitemap: https://sealandtrip.com/sitemap.xml`

Automated tests to add:

- robots route returns sitemap URL from configured base URL
- robots route includes exact private paths
- robots route does not block `/tours`

Search Console checks:

- Use robots tester or URL Inspection for a public tour page.
- Confirm a private route is not crawlable or is noindex as intended.

## Rollback

- Revert to the prior robots route if legitimate public pages become blocked.
- Resubmit affected URLs in Search Console after correction.

## Done Criteria

- Robots output is explicit.
- Sitemap URL uses the production canonical domain.
- Public storefront pages are crawlable.
- Private and transactional pages are excluded.
- Route-level noindex exists where robots alone is not enough.

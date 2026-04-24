# Sitemap Improvement Plan

## Purpose

Make SeaLand Trip's `/sitemap.xml` a clean list of canonical, public, indexable URLs.

The sitemap should help Google discover the right pages, not expose drafts, inactive tours, query-string duplicates, private routes, or placeholder content.

## Scope

Affected file:

- `apps/storefront/src/app/sitemap.ts`

Related work:

- canonical metadata
- route redirects
- robots policy
- Search Console submission

## Current Baseline

Current implementation:

- Generates static storefront pages.
- Adds all tours from the database.
- Adds published blog posts.
- Adds category and location filter URLs using display names.
- Uses `NEXT_PUBLIC_BASE_URL` or a DuckDNS fallback.

Known gaps:

- Tours are not filtered by active/public status.
- Category and location URLs use `name` while `/tours` filtering expects `slug`.
- Query-string URLs are included without a clear canonical landing page strategy.
- Database failure could break the sitemap response.
- Some static pages in the sitemap may be placeholders or low-value pages.

## Sitemap Policy

Include:

- `/`
- `/tours`
- active tour detail pages with canonical slugs
- `/blog`
- published blog posts
- `/about-us`
- `/contact-us`
- `/faq`
- legal pages if they should be public
- real category or destination landing pages once those routes exist

Exclude:

- draft or inactive tours
- unpublished or future-dated posts
- admin routes
- auth routes
- profile, cart, checkout, wishlist
- preview pages
- API routes
- query-string filter URLs unless intentionally indexable
- placeholder pages until they contain real content

## Implementation Tasks

### Task 1 - Centralize Base URL

Use the shared public base URL helper from `seo_plan.md`.

Acceptance:

- `sitemap.ts` no longer duplicates base URL fallback logic.

### Task 2 - Filter Tours

Change tour query to active public tours only.

Recommended query shape:

```ts
where: { status: 'active' }
```

Also select only required fields:

```ts
select: { slug: true, id: true, updatedAt: true }
```

Acceptance:

- Draft and inactive tours never appear in the sitemap.

### Task 3 - Use Canonical Tour URLs

Rules:

- Prefer slug.
- Use ID only if no slug exists and that URL is a valid public canonical.
- If slug is required for production SEO, exclude records without slug until fixed.

Acceptance:

- Sitemap tour URLs match tour page canonical URLs.

### Task 4 - Fix Taxonomy URL Strategy

Recommended V1:

- Remove query-string category and location URLs from sitemap.
- Add them later only after real routes exist, such as:

```text
/tours/categories/[slug]
/tours/destinations/[slug]
```

Alternative temporary option:

- Use `slug`, not `name`, for query URLs.
- Add canonical/noindex rules to avoid duplicate indexing.

Acceptance:

- Sitemap does not include broken or duplicate taxonomy URLs.

### Task 5 - Review Static Pages

Keep:

- `/`
- `/tours`
- `/blog`
- `/about-us`
- `/contact-us`
- `/faq`
- `/privacy-policy`
- `/returns-and-refunds`
- `/terms-and-conditions`

Review or exclude until content is real:

- `/activities`
- `/hotels`
- `/rental_cars`
- `/packages` if not production-ready

Acceptance:

- Static sitemap entries are valuable and public.

### Task 6 - Failure Containment

Wrap dynamic database reads so static sitemap entries can still render if one query fails.

Rules:

- Log dynamic sitemap query failures server-side.
- Return static pages if dynamic sections fail.
- Do not expose stack traces in the response.

Acceptance:

- Sitemap route does not fail completely because one database query fails.

### Task 7 - Add Tests

Recommended tests:

- active tours are included
- draft tours are excluded
- published posts are included
- draft posts are excluded
- private routes are absent
- query-string taxonomy URLs are absent unless intentionally enabled
- emitted URLs use configured base URL

## Verification

Local or deployed checks:

```bash
curl https://sealandtrip.com/sitemap.xml
```

Manual review:

- No admin/auth/profile/cart/checkout URLs.
- No draft/inactive tours.
- No duplicate ID and slug URLs for the same tour.
- No DuckDNS URLs after production domain launch.
- XML is valid.

Search Console:

- Submit sitemap.
- Confirm fetch success.
- Resolve "Submitted URL blocked by robots" errors.
- Resolve "Page with redirect" entries caused by sitemap URLs.

## Rollback

- If the sitemap becomes invalid, revert to static pages only.
- Keep Search Console property active.
- Resubmit the corrected sitemap after deploy.

## Done Criteria

- Sitemap contains only canonical public URLs.
- Dynamic entries are filtered correctly.
- Taxonomy URLs are either real landing pages or excluded.
- Production sitemap uses the canonical domain.
- Search Console accepts the submitted sitemap.

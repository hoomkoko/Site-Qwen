# Google Search Console Implementation Plan

## Purpose

Establish Google Search Console as the operational source for indexing, sitemap submission, crawl diagnostics, and post-launch SEO monitoring.

Search Console is not a code-only task. It requires a verified property, a correct production domain, a submitted sitemap, and an ongoing review rhythm.

## Scope

Affected areas:

- production domain ownership verification
- storefront metadata verification support if needed
- sitemap submission
- URL inspection and indexing diagnostics
- search performance monitoring

Out of scope:

- Paid Google Ads
- Google Analytics setup unless handled separately
- Content writing

## Current Baseline

Repo inspection found:

- `robots.ts` exists.
- `sitemap.ts` exists.
- No code-level `google-site-verification` metadata was found.
- Existing SEO notes state that Search Console is not set up and the sitemap has not been submitted.
- `NEXT_PUBLIC_BASE_URL` is missing from local `.env`, so production domain discipline must be fixed before submission.

## Recommended Property Type

Use a Domain property in Google Search Console.

Why:

- It covers `http`, `https`, `www`, and non-`www` variants.
- It survives URL prefix changes.
- It is the right fit before a domain migration from DuckDNS to a final domain.

Verification method:

- DNS TXT record through Cloudflare or the domain DNS provider.

Fallback method:

- HTML meta tag using Next.js metadata if DNS verification is delayed.

## Phase 1 - Domain Readiness

Tasks:

- Confirm the final canonical domain.
- Configure `NEXT_PUBLIC_BASE_URL` in production.
- Confirm `/robots.txt` and `/sitemap.xml` render with the final domain.
- Confirm non-canonical domain variants redirect to the canonical domain.

Acceptance:

- One production origin is canonical.
- Sitemap emits only canonical-domain URLs.

## Phase 2 - Search Console Property

Tasks:

- Open Google Search Console.
- Add a Domain property for the final domain.
- Add the DNS TXT verification record.
- Wait for DNS propagation.
- Complete verification.
- Add relevant team members with least-privilege access.

Acceptance:

- Property is verified.
- Ownership is not tied to a single developer's private account only.

## Phase 3 - Optional Meta Verification Support

Use only if DNS verification cannot be completed promptly.

Implementation option:

```env
GOOGLE_SITE_VERIFICATION=
```

Add to root metadata:

```ts
verification: {
  google: process.env.GOOGLE_SITE_VERIFICATION,
}
```

Rules:

- Do not hardcode the verification token.
- Keep DNS verification as the preferred long-term method.

Acceptance:

- HTML source contains the verification meta tag only when the env var is set.
- No token is committed to the repository.

## Phase 4 - Sitemap Submission

Tasks:

- Submit:

```text
https://sealandtrip.com/sitemap.xml
```

- Confirm the sitemap fetch succeeds.
- Confirm submitted URL count roughly matches expected public URL count.
- Fix any "could not fetch" or parsing errors before moving on.

Acceptance:

- Sitemap status is successful.
- Submitted URLs are canonical and indexable.

## Phase 5 - URL Inspection

Inspect priority URLs:

- home
- `/tours`
- at least three active tour detail pages
- `/blog`
- at least one published blog post
- `/about-us`
- `/contact-us`
- `/faq`
- `/robots.txt`
- `/sitemap.xml`

For each inspected URL, record:

- crawl allowed
- indexing allowed
- canonical selected by Google
- page fetch status
- mobile usability issues
- structured data enhancements

Acceptance:

- Priority URLs are eligible for indexing.
- Google-selected canonical matches the app canonical.

## Phase 6 - Monitoring Rhythm

First 14 days after launch:

- Check indexing status every 2-3 days.
- Watch redirect states for legacy URLs.
- Watch 404s and soft 404s.
- Watch excluded pages for accidental private/public mistakes.
- Check crawl stats after sitemap submission.

Ongoing monthly:

- Review coverage.
- Review search performance.
- Review top queries and pages.
- Review structured data enhancements.
- Review manual actions and security issues.

## Issue Response Playbook

| Search Console issue | First response |
| --- | --- |
| Sitemap could not be fetched | Check production route, status code, XML validity, robots policy |
| Submitted URL blocked by robots | Fix robots policy or remove URL from sitemap |
| Duplicate without user-selected canonical | Add or fix canonical URL |
| Alternate page with proper canonical | Usually acceptable if intentional |
| Page with redirect | Acceptable for legacy URLs, but not for sitemap URLs |
| Crawled currently not indexed | Improve content quality, internal linking, and canonical clarity |
| Soft 404 | Remove placeholder content or add noindex |

## Verification

Manual checks:

```bash
curl -I https://sealandtrip.com/robots.txt
curl -I https://sealandtrip.com/sitemap.xml
```

Browser checks:

- View page source for canonical and verification metadata.
- Confirm sitemap opens in the browser.
- Confirm Search Console shows successful submission.

## Done Criteria

- Domain property is verified.
- Sitemap is submitted and fetched successfully.
- Priority URLs are inspected.
- Monitoring cadence is documented.
- Any code-level verification token is environment-driven and not committed.

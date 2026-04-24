# SeaLand Final Implementation Roadmap

## Purpose

This roadmap defines the recommended implementation order for every plan in this folder.

The work will be done by two engineers:

- Person A: application code, storefront behavior, tests, and repo-level implementation
- Person B: infrastructure, external consoles, production configuration, operational validation, and cross-checking

Both people can work in parallel, but dependency gates must be respected.

## Plans Covered

| Order | Plan | Primary owner | Secondary reviewer |
| --- | --- | --- | --- |
| 1 | `security_plan.md` | A | B |
| 2 | `seo_plan.md` | A | B |
| 3 | `robots_txt_plan.md` | A | B |
| 4 | `sitemap_plan.md` | A | B |
| 5 | `google_search_console_plan.md` | B | A |
| 6 | `cloudflare_plan.md` | B | A |
| 7 | `iyzico_plan.md` | A | B |
| 8 | `google_oauth_plan.md` | A | B |

## Dependency Map

```text
Security baseline
  -> SEO base URL discipline
  -> robots.txt and sitemap cleanup
  -> production domain / Cloudflare
  -> Google Search Console verification and sitemap submission
  -> Iyzico production payment readiness
  -> Google OAuth production auth expansion
```

Key dependency rules:

- Search Console should not be submitted until the canonical production domain and sitemap policy are correct.
- Iyzico production cannot be finalized until HTTPS and `NEXT_PUBLIC_BASE_URL` are correct.
- Google OAuth production redirect URIs cannot be finalized until the canonical domain is stable.
- Cloudflare/R2 media work must not break existing media rendering or payment callbacks.
- Security hardening should start first because it affects every later production-facing feature.

## Workstream Ownership

### Person A

Primary focus:

- code changes in `apps/storefront`
- shared helpers and tests
- robots and sitemap implementation
- payment hardening
- Google OAuth implementation
- verification commands

Guardrails:

- Do not change DNS, payment console, or Google console settings without Person B confirming the environment.
- Do not submit sitemap or payment callbacks externally until B confirms the production domain.

### Person B

Primary focus:

- Cloudflare and DNS setup
- Search Console setup
- production environment variables
- Iyzico merchant/admin console configuration
- Google Cloud OAuth console setup
- external validation and monitoring

Guardrails:

- Do not point production traffic to new code until Person A confirms build, tests, and smoke checks.
- Do not submit Search Console sitemap until A confirms sitemap correctness.

## Phase 0 - Preparation

Goal:

Create a safe starting point before touching production-facing behavior.

Person A:

- Review current `robots.ts`, `sitemap.ts`, `layout.tsx`, tour metadata, blog metadata, payment routes, and auth routes.
- Confirm the exact implementation tasks from `security_plan.md`, `seo_plan.md`, `robots_txt_plan.md`, and `sitemap_plan.md`.
- Add a small tracking checklist in the issue or working document.

Person B:

- Confirm domain ownership status.
- Confirm Cloudflare account access.
- Confirm Google Search Console account access.
- Confirm Google Cloud account access for OAuth.
- Confirm Iyzico merchant/sandbox access.
- Export current production environment variables without exposing secrets in chat or commits.

Gate to continue:

- A and B agree on canonical production domain.
- Current deployment and rollback path are known.
- Database and uploads backup approach is confirmed.

## Phase 1 - Security and Configuration Baseline

Related plan:

- `security_plan.md`

Person A:

- Add or tighten server-side checks where the implementation plan requires them.
- Review auth/session cookie behavior.
- Review payment and booking state mutation boundaries.
- Add focused tests for high-risk paths.

Person B:

- Inventory production secrets.
- Confirm no required production env var is missing.
- Confirm deployment platform secret storage and owner access.
- Prepare secret rotation list if any value is uncertain.

Gate to continue:

- No known secrets are committed.
- Production environment expectations are documented.
- Critical protected routes and mutations are server-side enforced.

## Phase 2 - SEO Base URL and Crawl Controls

Related plans:

- `seo_plan.md`
- `robots_txt_plan.md`

Person A:

- Add a central public base URL helper.
- Update metadata, robots, sitemap, and public-link generation to use it where in scope.
- Update `robots.ts` exact and nested route policy.
- Add route-level noindex metadata to private and low-value pages where appropriate.
- Add tests for robots output.

Person B:

- Confirm final production `NEXT_PUBLIC_BASE_URL`.
- Prepare deployment environment updates.
- Validate current public routes that should remain crawlable.

Gate to continue:

- `/robots.txt` is intentional.
- Public pages are crawlable.
- Private and transactional pages are excluded or noindexed.

## Phase 3 - Sitemap Cleanup

Related plan:

- `sitemap_plan.md`

Person A:

- Filter sitemap tours to active public tours only.
- Filter posts to published public posts only.
- Remove or fix query-string taxonomy URLs.
- Ensure sitemap URLs match canonical metadata.
- Add tests for inclusion and exclusion rules.

Person B:

- Prepare expected URL count from current content.
- Check deployed sitemap output after A's changes are released.
- Record any unexpected URL classes for follow-up.

Gate to continue:

- `/sitemap.xml` emits canonical production-intended URLs only.
- No draft, private, checkout, profile, admin, or preview URLs appear.

## Phase 4 - Domain, Cloudflare, and Production Perimeter

Related plan:

- `cloudflare_plan.md`

Person A:

- Update CSP/image host configuration needed for Cloudflare and R2.
- Keep local upload fallback working if R2 migration is not complete.
- Smoke-test storefront, auth, checkout, and media after domain changes.

Person B:

- Configure Cloudflare DNS.
- Configure TLS and redirects.
- Optionally configure Cloudflare Tunnel.
- Configure WAF and cache rules.
- Prepare R2 bucket and credentials if media migration is included in this rollout.

Gate to continue:

- Canonical domain serves the app over HTTPS.
- Non-canonical domain redirects correctly.
- Payment callback URL remains reachable.
- `/robots.txt` and `/sitemap.xml` use the canonical domain.

## Phase 5 - Google Search Console

Related plan:

- `google_search_console_plan.md`

Person A:

- Add optional env-driven meta verification support only if DNS verification cannot be completed.
- Validate sitemap output before submission.
- Inspect HTML source for canonical and robots metadata on priority pages.

Person B:

- Create the Search Console domain property.
- Add DNS TXT verification.
- Submit the sitemap.
- Inspect priority URLs.
- Start the first 14-day monitoring log.

Gate to continue:

- Search Console property is verified.
- Sitemap fetch succeeds.
- Priority URLs are eligible for indexing.

## Phase 6 - Iyzico Production Readiness

Related plan:

- `iyzico_plan.md`

Person A:

- Harden payment initialization.
- Harden callback verification and idempotency.
- Ensure server-side price and promo validation.
- Add payment and checkout tests.
- Verify booking and revenue state consistency.

Person B:

- Configure Iyzico merchant panel.
- Confirm callback URL and production credentials.
- Coordinate merchant approval requirements.
- Monitor first production transactions.

Gate to continue:

- Sandbox test matrix passes.
- Production credentials are configured securely.
- Controlled production payment test passes if allowed.

## Phase 7 - Google OAuth

Related plan:

- `google_oauth_plan.md`

Person A:

- Add Account model and migration.
- Implement OAuth start and callback routes.
- Add account linking logic.
- Add login/profile UI states.
- Add tests for new, existing, linked, and conflict accounts.

Person B:

- Configure Google Cloud OAuth consent screen.
- Configure redirect URIs for local, staging, and production.
- Store OAuth credentials in deployment secrets.
- Validate production OAuth console status.

Gate to continue:

- Google login works in staging and production.
- Password login still works.
- Account linking does not orphan bookings.

## Parallel Execution Schedule

### Week 1

Person A:

- Security baseline review.
- Base URL helper.
- Robots and noindex implementation.

Person B:

- Domain, Cloudflare, Search Console, Google Cloud, and Iyzico access audit.
- Production env var inventory.

Shared checkpoint:

- Confirm canonical domain and deployment prerequisites.

### Week 2

Person A:

- Sitemap cleanup.
- SEO metadata corrections.
- Initial security tests.

Person B:

- Cloudflare DNS/TLS preparation.
- Search Console property preparation.
- Expected sitemap URL count review.

Shared checkpoint:

- Review deployed robots and sitemap before external submission.

### Week 3

Person A:

- Cloudflare/R2 compatibility changes.
- Payment initialization and callback hardening.

Person B:

- Cloudflare rollout.
- Search Console verification and sitemap submission.
- Iyzico merchant configuration.

Shared checkpoint:

- Verify domain, sitemap, Search Console, and payment callback reachability.

### Week 4

Person A:

- Complete Iyzico sandbox matrix.
- Begin Google OAuth implementation if payment gates are stable.

Person B:

- Monitor Search Console.
- Coordinate Iyzico approval.
- Configure Google OAuth console.

Shared checkpoint:

- Decide whether to release Google OAuth before or after Iyzico production approval.

## Cross-Review Rules

- Person A reviews B's external configuration outputs against the repo assumptions.
- Person B reviews A's deployed behavior against real production consoles.
- Every phase needs one implementation owner and one reviewer.
- No external submission happens before the code owner confirms the generated output.
- No production deploy happens before the environment owner confirms required secrets and domain settings.

## Verification Gates

Minimum commands when code changes are made:

```bash
npm run typecheck
npm run lint
npm run build
```

Run focused tests where they exist:

```bash
npm run test
```

Manual verification:

- `/robots.txt`
- `/sitemap.xml`
- canonical metadata on priority pages
- Search Console sitemap fetch
- checkout payment success and failure
- auth login/logout
- Google OAuth login when implemented
- media upload/render if R2 changes are included

## Roadmap Done Criteria

- All plans in this folder have an owner, order, and verification gate.
- Canonical domain is stable.
- Search Console is verified and sitemap is submitted.
- Robots and sitemap output are correct.
- Security hardening is not left as frontend-only behavior.
- Iyzico production flow is ready or clearly blocked by merchant approval.
- Google OAuth is ready or clearly scheduled after payment/domain stabilization.
- Remaining work is documented by phase, not hidden.

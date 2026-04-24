# Cloudflare, Domain, Tunnel, and R2 Migration Plan

## Purpose

This plan moves SeaLand Trip toward a stable production perimeter:

- real production domain
- Cloudflare DNS and security controls
- optional Cloudflare Tunnel for origin protection
- Cloudflare R2 for durable media storage
- predictable cache and image delivery behavior

The migration must improve reliability without breaking bookings, payments, media, or storefront SEO.

## Scope

Affected areas:

- DNS and production domain routing
- Coolify deployment settings
- `NEXT_PUBLIC_BASE_URL`
- public uploads and media delivery
- CSP and image host policy
- backup and rollback procedures

Out of scope:

- Redesigning the storefront
- Replacing the full media domain model
- Moving database hosting
- Rewriting payment logic except for domain/callback compatibility

## Target Architecture

Recommended production shape:

```text
Visitor
  -> Cloudflare DNS / WAF / cache
  -> Cloudflare Tunnel or proxied HTTPS origin
  -> Coolify / Next.js storefront container
  -> Postgres
  -> Cloudflare R2 for persistent media assets
```

Recommended domains:

- `https://sealandtrip.com` as the canonical storefront origin
- `https://www.sealandtrip.com` redirects to canonical origin, or the reverse if the business chooses `www`
- `https://assets.sealandtrip.com` for R2 public media delivery if R2 is adopted
- separate super-admin domain if exposed publicly

## Prerequisites

- Final production domain selected and owned.
- Current DuckDNS deployment backed up.
- Database backup completed.
- Uploaded media backed up.
- Coolify environment variables exported.
- Payment callback URLs inventoried.
- Search Console migration plan ready.

Required backup checklist:

```bash
pg_dump "$DATABASE_URL" > sealand-before-cloudflare.sql
tar -czf sealand-uploads-before-cloudflare.tar.gz apps/storefront/public/uploads
```

## Phase 1 - Domain and DNS

Tasks:

- Add the domain to Cloudflare.
- Move nameservers to Cloudflare.
- Create DNS records for the storefront.
- Decide canonical host: apex or `www`.
- Configure redirect from the non-canonical host.
- Keep DuckDNS reachable until production validation is complete.

Recommended DNS records:

| Type | Name | Target | Proxy |
| --- | --- | --- | --- |
| A or CNAME | `@` | origin or tunnel target | Proxied |
| CNAME | `www` | canonical host | Proxied |
| CNAME | `assets` | R2 custom domain | Proxied |

Acceptance:

- Canonical domain resolves globally.
- HTTPS works.
- Non-canonical host redirects with 301.
- `NEXT_PUBLIC_BASE_URL` points to the canonical production domain.

## Phase 2 - Cloudflare TLS and Security Baseline

Tasks:

- Set SSL/TLS mode to Full Strict when the origin has a valid certificate.
- Enable Always Use HTTPS.
- Enable Automatic HTTPS Rewrites if compatible.
- Enable Brotli.
- Configure HSTS only after the final domain is stable.
- Add WAF managed rules.
- Add rate limiting for sensitive endpoints when available.

Security-sensitive endpoints:

- `/api/auth/*`
- `/api/payments/*`
- `/api/bookings/*`
- `/api/contact`
- admin API routes

Acceptance:

- No mixed-content warnings.
- Payment callbacks still reach the app.
- Auth and booking flows work over HTTPS.

## Phase 3 - Cloudflare Tunnel Option

Use a tunnel if the team wants to remove direct inbound exposure to the origin server.

Tasks:

- Create a Cloudflare Zero Trust tunnel.
- Install `cloudflared` on the server or as a sidecar container.
- Map public hostnames to the correct Coolify service.
- Confirm app health through the tunnel.
- Close public inbound ports only after validation.

Validation:

```bash
curl -I https://sealandtrip.com
curl -I https://sealandtrip.com/api/health
```

Acceptance:

- Storefront loads through the tunnel.
- `/api/health` returns a healthy response.
- Payment provider callbacks can reach the public callback URL.
- SSH access remains available through a controlled path.

## Phase 4 - R2 Media Storage

Tasks:

- Create an R2 bucket for production media.
- Configure a custom domain such as `assets.sealandtrip.com`.
- Create least-privilege R2 API credentials.
- Add CORS rules for browser-based image usage.
- Add environment variables to Coolify.

Recommended environment variables:

```env
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
R2_PUBLIC_BASE_URL=https://assets.sealandtrip.com
```

Application changes:

- Add an R2-compatible S3 client.
- Update upload routes to write to R2.
- Store public asset URLs or stable asset keys consistently.
- Keep backward compatibility for existing local uploads.
- Update image remote patterns and CSP image sources.
- Update media delete and replace flows.

Acceptance:

- New uploads are stored in R2.
- Existing local uploads still render.
- Media replacement works.
- Admin and storefront use the same asset truth.
- Broken media states remain explicit and actionable.

## Phase 5 - Existing Media Migration

Tasks:

- Build a dry-run migration script.
- Upload existing local media to R2.
- Preserve references or update database records in a controlled migration.
- Keep a mapping file from old URL to new URL.
- Verify representative tour galleries, homepage media, blog images, and review photos.

Acceptance:

- Dry run reports expected file count and size.
- Production migration is repeatable.
- No visible media regressions on priority pages.

## Phase 6 - Cache Strategy

Recommended rules:

- HTML: respect Next.js and avoid aggressive edge caching unless intentional.
- Static assets: long cache with immutable filenames.
- R2 media: long cache where replacements create new keys, shorter cache where URLs are reused.
- API routes: bypass cache by default.
- Admin routes: bypass cache.

Acceptance:

- Storefront remains fresh after publish actions.
- Checkout and profile responses are never cached publicly.
- Media delivery improves without stale operational data.

## Phase 7 - SEO and Search Migration

Tasks:

- Update `NEXT_PUBLIC_BASE_URL`.
- Confirm metadata, canonical URLs, robots output, and sitemap output use the final domain.
- Submit the final sitemap in Google Search Console.
- Monitor redirect and indexing states for the first two weeks.

Acceptance:

- `/robots.txt` references the final sitemap URL.
- `/sitemap.xml` emits final-domain URLs.
- Search Console can fetch the sitemap.

## Verification

Run:

```bash
npm run typecheck
npm run lint
npm run build
```

Manual checks:

- Home, tour detail, cart, checkout, payment callback, login, profile, admin gateway.
- Upload, replace, and render media.
- `robots.txt`, `sitemap.xml`, canonical tags.
- Security headers and CSP.
- Cloudflare analytics and firewall events.

## Rollback

DNS rollback:

- Return DNS to direct origin or previous provider if Cloudflare routing fails.

Tunnel rollback:

- Disable tunnel hostname and reopen known-good origin routing.

R2 rollback:

- Keep local upload serving path until migration is proven.
- Repoint uploads to local storage if R2 write failures appear.

Domain rollback:

- Keep DuckDNS available until the final domain has passed payment, booking, and indexing checks.

## Done Criteria

- Production domain is stable.
- HTTPS and redirects are correct.
- `NEXT_PUBLIC_BASE_URL` is correct.
- Payment, booking, auth, uploads, media rendering, SEO outputs, and admin gateway are verified.
- Backup and rollback artifacts exist.

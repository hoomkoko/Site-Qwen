# SeaLand Project Information

> Purpose: this file stores important operational facts for the SeaLand project.  
> Audience: project owner, maintainers, deployment operators, and future engineers.  
> Last updated: 24 April 2026.  
> Security rule: keep real secrets in Coolify or the relevant provider dashboard, not in this document.

## 1. Project Identity

| Item | Value |
| --- | --- |
| Product name | SeaLand Trip |
| Repository | `https://github.com/erencankur/sealand-next` |
| Repository visibility | Private |
| Root package | `sealand-platform` |
| Package manager | `npm@11.11.0` |
| Architecture | Monorepo |
| Main customer app | `apps/storefront` |
| Internal admin app | `apps/super-admin` |
| Shared code | `packages/*` |

## 2. Product Rule

SeaLand is a SeaLand-specific tourism storefront and internal operating system.

The platform should prioritize:

- tours
- options
- pricing and availability
- media
- homepage content
- categories and destinations
- bookings and revenue visibility
- staff users, roles, and governance
- review moderation
- storefront preview and publishing

The platform should not drift into:

- generic supplier workflows
- marketplace abstractions
- fake preview pages
- release-center theater
- dead-end read-only admin modules

## 3. Current Product Surfaces

| Surface | Path | Runtime port | Notes |
| --- | --- | --- | --- |
| Storefront | `apps/storefront` | `3000` | Public site, APIs, Prisma schema, checkout, SEO. |
| Super-admin | `apps/super-admin` | `3002` | Dedicated operational admin surface. |
| Packages | `packages/*` | none | Shared code and contracts. |

## 4. VPS and Hosting

| Item | Current value |
| --- | --- |
| VPS IPv4 | `187.124.170.232` |
| Server specs | 2 vCPU, 8 GB RAM, 100 GB SSD |
| OS | Ubuntu 24.04 LTS |
| Region | Frankfurt |
| Current access note | SSH password access was previously documented; key-based SSH should be preferred before production hardening. |
| Platform | Coolify |
| Coolify dashboard | `http://187.124.170.232:8000/` |

## 5. Current Deployment State

| Item | Current value |
| --- | --- |
| Coolify application name | `SeaLand` |
| Application type | Dockerfile |
| Storefront public temporary URL | `http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io` |
| Direct `:3000` URL | Not expected to work publicly because Coolify/Traefik handles routing. |
| Production canonical domain | Planned: `https://sealandtrip.com` |
| Domain status | Domain migration is pending. |
| HTTPS status | Pending final domain / Cloudflare / SSL setup. |
| Nginx | Not installed separately; Coolify/Traefik is the active routing layer. |

## 6. Database

| Item | Current value |
| --- | --- |
| Database engine | PostgreSQL |
| Deployment | Coolify-managed Docker database |
| Coolify database name | `SeaLandDB` |
| Database user | `postgres` |
| Prisma schema | `apps/storefront/prisma/schema.prisma` |
| Prisma model count | 46 models |
| Prisma enum count | 14 enums |
| Migration status previously documented | Migrations applied and seed completed. Re-check before any production change. |

Sensitive value policy:

- Do not write the real `DATABASE_URL` here.
- Store it only in Coolify environment variables and local `.env` files that are not committed.
- Use masked examples such as `postgres://postgres:***@host:5432/postgres`.

## 7. Git and Branching

| Item | Value |
| --- | --- |
| Remote | `https://github.com/erencankur/sealand-next.git` |
| Main branch | `main` |
| Coolify repo connection | Configured through GitHub/Coolify integration. |

Operational rule:

- Before production deploys, check the exact commit that Coolify is deploying.
- Keep deployment notes tied to commit hashes when a production issue is investigated.

## 8. Required Environment Variables

### Storefront required variables

| Variable | Required | Build time | Runtime | Notes |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Yes | Yes | Yes | PostgreSQL connection string. Keep secret. |
| `JWT_SECRET` | Yes | Yes | Yes | Minimum 32 characters. Keep secret. |
| `NODE_ENV` | Yes | Yes | Yes | Use `production` in production. |
| `NEXT_PUBLIC_BASE_URL` | Yes | Yes | Yes | Canonical storefront URL. Temporary URL can be used before final domain. |

### Storefront service variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `IYZICO_API_KEY` | Payments | Keep secret. |
| `IYZICO_SECRET_KEY` | Payments | Keep secret. |
| `IYZICO_BASE_URL` | Payments | Sandbox or production endpoint. Production must not use sandbox URL. |
| `RESEND_API_KEY` | Email | Keep secret. |
| `HCAPTCHA_SECRET_KEY` | CAPTCHA verification | Keep secret. |
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | CAPTCHA widget | Public site key. |
| `SENTRY_DSN` | Server/edge error tracking | Optional until Sentry is enabled. |
| `NEXT_PUBLIC_SENTRY_DSN` | Browser error tracking | Optional until Sentry is enabled. |
| `SUPER_ADMIN_ORIGIN` | Admin CORS | Use when super-admin is hosted separately. |
| `NEXT_PUBLIC_SUPER_ADMIN_URL` | Legacy admin redirects | Points storefront legacy admin pages to super-admin. |

### Super-admin variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `SEALAND_ADMIN_GATEWAY_URL` | Preferred storefront/admin API gateway | Use when available. |
| `STOREFRONT_INTERNAL_URL` | Internal gateway fallback | Useful in same network. |
| `NEXT_PUBLIC_STOREFRONT_URL` | Public storefront fallback | Accepted by gateway logic. |
| `NEXT_PUBLIC_SUPER_ADMIN_ENV` | UI environment label | Example: `Production`. |
| `SUPER_ADMIN_SMOKE_EMAIL` | Smoke tests | Keep private. |
| `SUPER_ADMIN_SMOKE_PASSWORD` | Smoke tests | Keep secret. |

## 9. Environment Variable Rules

- Never commit real `DATABASE_URL`, `JWT_SECRET`, Iyzico secrets, Resend keys, hCaptcha secrets, Sentry DSNs, or smoke test passwords.
- Rotate any secret that was previously stored in plain documentation.
- Keep `NEXT_PUBLIC_BASE_URL` accurate because it affects SEO, emails, auth cookie behavior, and Iyzico callback URLs.
- In production, `NEXT_PUBLIC_BASE_URL` should eventually become `https://sealandtrip.com`.
- For local development, use localhost or the dev server value generated by the tooling.

## 10. Build and Runtime Commands

Root commands:

```bash
npm run dev
npm run dev:storefront
npm run dev:super-admin
npm run build
npm run lint
npm run typecheck
npm run test
```

Storefront commands:

```bash
cd apps/storefront
npm run db:generate
npm run db:status
npm run db:validate
npm run build
npm run typecheck
npm run lint
npm run test
```

Super-admin commands:

```bash
cd apps/super-admin
npm run build
npm run typecheck
npm run lint
npm run test
npm run test:e2e
```

## 11. Deployment Checklist

Before deploy:

- Confirm the target branch and commit.
- Confirm `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, and `NEXT_PUBLIC_BASE_URL` are present in Coolify.
- Confirm required service secrets for the deployed features are present.
- Confirm database backup status if the deploy includes migrations.
- Confirm upload persistence if media behavior changed.

After deploy:

- Open the storefront homepage.
- Open `/tours`.
- Open a tour detail page.
- Open `/api/health`.
- Open `/robots.txt`.
- Open `/sitemap.xml`.
- Test login/logout if auth changed.
- Test checkout success/failure in sandbox if payment changed.
- Check Coolify logs for runtime errors.

## 12. Database Operations

Migration command:

```bash
npx prisma migrate deploy
```

Seed command:

```bash
npm run seed
```

Database check command:

```bash
cd apps/storefront
npm run db:check
```

Operational rules:

- Run migrations from the environment that has the correct `DATABASE_URL`.
- Do not run destructive schema changes without a database backup.
- Re-check seed behavior before running it in production because seed scripts can modify existing records.

## 13. Current Known External-Service Status

| Service | Status | Next action |
| --- | --- | --- |
| Cloudflare | Planned | Follow `docs/plans_to_be_implemented_last/cloudflare_plan.md`. |
| Google Search Console | Not confirmed as completed | Verify domain and submit sitemap after SEO cleanup. |
| Iyzico production | Pending | Complete callback hardening, domain/SSL, and merchant setup. |
| Google OAuth | Planned | Implement after domain stability and OAuth console setup. |
| Resend email | Requires production key | Add secret and test booking/account emails. |
| hCaptcha | Requires site and secret keys | Add keys and test registration/contact flows. |
| Sentry | Dependency present | Add DSNs and confirm events in dashboard. |
| Cloudflare R2 | Planned | Use for durable media storage when migration begins. |

## 14. SEO-Critical Facts

Current SEO surfaces:

- `apps/storefront/src/app/layout.tsx`
- `apps/storefront/src/app/robots.ts`
- `apps/storefront/src/app/sitemap.ts`
- `apps/storefront/src/app/tours/[id]/page.tsx`
- `apps/storefront/src/app/blog/[slug]/page.tsx`

Important current facts:

- `robots.ts` exists.
- `sitemap.ts` exists.
- Google Search Console setup is not confirmed.
- `NEXT_PUBLIC_BASE_URL` must be correct before sitemap submission.
- The target production domain is `https://sealandtrip.com`.

Related plans:

- `docs/plans_to_be_implemented_last/seo_plan.md`
- `docs/plans_to_be_implemented_last/google_search_console_plan.md`
- `docs/plans_to_be_implemented_last/robots_txt_plan.md`
- `docs/plans_to_be_implemented_last/sitemap_plan.md`

## 15. Current High-Priority Risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Real secrets were historically documented in plain text | Secrets can be copied or leaked. | Rotate sensitive values and keep docs masked. |
| Final domain is not yet active for this app | SEO, payments, email links, and OAuth callbacks depend on the canonical URL. | Complete Cloudflare/domain work. |
| Search Console not confirmed | Indexing cannot be monitored reliably. | Verify property and submit sitemap. |
| Iyzico production not complete | Real payments require domain, SSL, credentials, and callback hardening. | Follow Iyzico production plan. |
| Uploads depend on runtime persistence | Media can be fragile if volume/backups are misconfigured. | Move toward R2 or confirm backups. |
| Legacy admin routes still exist in storefront | Operational ownership can be confusing. | Continue converging workflows into super-admin. |

## 16. Important Documentation

Technical explanation:

- `docs/info_and_explanation/EXP.md`

Database guide:

- `docs/info_and_explanation/prisma-database-check-guide.md`

Final implementation roadmap:

- `docs/plans_to_be_implemented_last/roadmap.md`

Core readiness docs:

- `docs/codex-definition-of-done.md`
- `docs/codex-task-template.md`
- `docs/codex-ui-checklist.md`

## 17. Operational Ownership Notes

Use this split when two people work in parallel:

- Person A owns code implementation, tests, and repo verification.
- Person B owns infrastructure consoles, DNS, Search Console, payment provider setup, OAuth provider setup, and production environment configuration.

The current two-person roadmap is:

```text
docs/plans_to_be_implemented_last/roadmap.md
```

## 18. Safe Information Policy

This file may contain:

- public URLs
- non-secret architecture facts
- masked connection examples
- environment variable names
- operational checklists
- service status summaries

This file must not contain:

- database passwords
- JWT secrets
- API keys
- OAuth client secrets
- payment provider secrets
- smoke test passwords
- private recovery codes

If a secret is accidentally added here, rotate it and remove it from git history if required.

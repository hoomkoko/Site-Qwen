# SeaLand Security Hardening Plan

## Purpose

Strengthen SeaLand Trip's storefront, super-admin, and shared runtime boundaries so that production operations can safely handle bookings, payments, user accounts, media, and staff workflows.

Security work must protect real workflows without creating fake confidence. Frontend hiding alone is never enough.

## Scope

Affected areas:

- authentication and sessions
- staff access control
- route and mutation authorization
- payment and booking integrity
- public API abuse protection
- secrets and deployment configuration
- security headers and CSP
- logging, monitoring, backups, and recovery

Out of scope:

- A full compliance certification program
- Replacing the auth system wholesale
- Enterprise IAM unless explicitly scheduled later

## Security Model

Trust zones:

| Zone | Examples | Security stance |
| --- | --- | --- |
| Public visitor | storefront pages, tour browsing | rate limited, no privileged data |
| Customer account | profile, bookings, wishlist | user-scoped access only |
| Payment boundary | checkout and callbacks | server-side validation required |
| Staff/admin | super-admin and admin APIs | role-gated and audited |
| Infrastructure | Coolify, database, secrets, Cloudflare | least privilege and backup discipline |

Core rules:

- Server-side authorization is mandatory for protected data and mutations.
- Staff role checks must exist on routes and mutations.
- Payment state changes must be traceable.
- Secrets must not be committed.
- Logs must help diagnose issues without leaking credentials, tokens, or payment data.

## Phase 1 - Source Integrity

Tasks:

- Search for committed secrets and remove any accidental exposure.
- Confirm `.env` files are ignored where appropriate.
- Add or update environment documentation without real secret values.
- Verify no merge conflict markers exist.

Acceptance:

- No secrets are present in tracked files.
- Required environment variables are documented.

## Phase 2 - Authentication and Sessions

Tasks:

- Review session cookie flags for production.
- Ensure secure cookies are enabled when `NEXT_PUBLIC_BASE_URL` uses HTTPS.
- Review password reset and email verification tokens for expiry and one-time use.
- Add rate limiting to login, registration, forgot password, and reset flows where practical.
- Ensure logout invalidates the current session.

Acceptance:

- Auth flows work.
- Session cookies are secure in production.
- Reset and verification tokens cannot be reused.

## Phase 3 - Staff and Super-Admin Authorization

Tasks:

- Enforce fixed SeaLand roles server-side.
- Ensure route access, mutation access, data access, and UI action visibility are aligned.
- Add authorization checks to server actions and API routes.
- Audit any legacy storefront `/admin` routes and determine whether they should be removed, redirected, or fully protected.

Acceptance:

- Staff routes are inaccessible without valid staff permission.
- Unauthorized mutations fail server-side.
- Role behavior is testable.

## Phase 4 - Public API Abuse Protection

Tasks:

- Add rate limiting or abuse controls to public write endpoints.
- Ensure contact/newsletter endpoints use anti-abuse checks.
- Review upload endpoints for file type, size, and ownership validation.
- Ensure API errors do not leak stack traces or sensitive implementation details.

Acceptance:

- Public write endpoints have meaningful abuse controls.
- Uploads are constrained and auditable.

## Phase 5 - Payment and Booking Integrity

Tasks:

- Implement the payment hardening tasks from `iyzico_plan.md`.
- Validate checkout totals server-side.
- Make payment callbacks idempotent.
- Protect booking state transitions.
- Record payment mismatch and callback failure events.

Acceptance:

- A client cannot forge a paid booking.
- Duplicate callbacks do not duplicate bookings.
- Payment failures are visible to operations.

## Phase 6 - Headers and Browser Security

Tasks:

- Review CSP for required third-party services only.
- Confirm `frame-ancestors` protects admin and storefront pages appropriately.
- Keep HSTS only when HTTPS is stable.
- Ensure uploaded media host patterns are explicit.
- Confirm Google OAuth, Iyzico, hCaptcha, maps, Sentry, and assets are represented only where needed.

Acceptance:

- CSP supports real app behavior.
- Browser console has no preventable CSP errors in critical flows.
- Security headers are present in production.

## Phase 7 - Secrets and Deployment Configuration

Tasks:

- Inventory required production secrets.
- Store secrets in Coolify or the deployment platform, not in code.
- Rotate any exposed or uncertain secrets.
- Separate sandbox and production payment credentials.
- Document owner and rotation policy for each secret.

Acceptance:

- Production deploy has all required secrets.
- No sandbox secret is used in production unless intentionally configured for staging.

## Phase 8 - Logging, Monitoring, and Auditing

Tasks:

- Add structured logging for auth failures, payment events, booking state changes, admin mutations, and upload failures.
- Avoid logging passwords, tokens, card data, or full secret values.
- Ensure Sentry or equivalent captures actionable errors.
- Add audit history for user access changes where super-admin requires it.

Acceptance:

- Operators can investigate failed bookings and payments.
- Sensitive values do not appear in logs.

## Phase 9 - Backup and Recovery

Tasks:

- Document database backup and restore steps.
- Document uploaded media backup strategy.
- Test restore in a non-production environment.
- Define recovery ownership and escalation steps.

Acceptance:

- Database restore is proven.
- Media recovery path is known.
- Recovery instructions are clear enough to execute under pressure.

## Verification

Run:

```bash
npm run typecheck
npm run lint
npm run build
npm run test
```

Security validation:

- route access tests
- mutation authorization tests
- auth abuse and token reuse tests
- payment callback replay test
- upload validation tests
- CSP checks in browser

## Rollout

1. Source and environment cleanup.
2. Auth/session hardening.
3. Staff/server-side authorization.
4. Payment and booking integrity.
5. Public API abuse controls.
6. Headers and CSP refinement.
7. Logging and backups.
8. Security regression tests.

## Done Criteria

- Protected data and mutations are enforced server-side.
- Payment and booking integrity checks are in place.
- Public write endpoints have abuse controls.
- Secrets are outside the repository.
- Logs are useful and safe.
- Backup and restore path is documented and tested.

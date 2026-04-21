## Summary
This document defines the end-to-end security architecture for SeaLand’s two production applications:

- `storefront`: public customer-facing application
- `super-admin`: primary internal control plane

The plan assumes:

- `super-admin` is the primary internal surface
- staff identity remains local for now
- TOTP MFA becomes mandatory for staff access
- guest checkout remains enabled
- current production edge is `Coolify + Traefik`
- future architecture must remain compatible with `Cloudflare Access + Tunnel + WAF + R2`
- rollout uses separate `production` and `staging` environments
- target assurance level is `PII + payment hardened`

---

## Security Architecture

### Trust Zones
1. Public zone
- Customer storefront
- Guest and registered-user flows
- Public APIs
- Payment initialization and callback handling

2. Internal zone
- Super-admin
- Remaining temporary storefront admin routes
- Internal reporting and privileged mutations

3. Infrastructure zone
- Coolify runtime
- PostgreSQL
- object/media storage
- secrets and deploy pipeline
- monitoring and backup systems

### Core Security Model
- Keep application-layer authorization in backend routes and server actions.
- Treat `super-admin` as the canonical strategic write surface.
- Keep `storefront /admin` only as a temporary fallback and progressively reduce its permissions and usage.
- Require strong session controls and MFA for all staff accounts.
- Keep payment card handling out of SeaLand systems by continuing to use hosted Iyzipay checkout.
- Move all rate limiting and brute-force controls to shared distributed storage.
- Design all internal access controls so they can later sit behind Cloudflare Zero Trust without rework.

---

## Implementation Changes

### 1. Identity, Authentication, and Sessions
- Keep the current JWT-based staff auth foundation for this phase.
- Add mandatory `TOTP MFA` for all staff roles before `super-admin` access.
- Extend session payload and validation to include:
  - `jti`
  - `aud`
  - `sessionVersion`
  - `mfa`
  - issued-at and absolute expiry checks
- Add revocable server-side session state for:
  - logout
  - revoke single session
  - revoke all sessions
  - forced session invalidation after password/MFA changes
- Add idle timeout and absolute session lifetime for staff sessions.
- Restrict raw token return so it is only available for the server-side super-admin gateway exchange, not general browser login flows.

### 2. MFA and Staff Security
- Add staff MFA enrollment flow with QR/TOTP secret generation.
- Add MFA verification challenge after password verification.
- Add one-time recovery codes.
- Require MFA enrollment for privileged staff roles.
- Add staff session/device visibility and revoke controls.
- Replace temporary-password handoff as the long-term provisioning model.
- Keep invite/create flows, but require password reset plus MFA setup on first secure use.

### 3. Password Reset and Verification Tokens
- Stop storing raw password-reset and email-verification tokens.
- Store only hashed tokens in the database.
- Enforce one-time use and hard expiry.
- Invalidate older reset tokens when a new one is issued.
- Add audit/security events for token issuance, use, failure, and replay.

### 4. Super-Admin Boundary Hardening
- Make `super-admin` the primary internal operating surface.
- Require all `super-admin -> storefront` gateway traffic to use internal service URLs only.
- Do not use public storefront origin as the production admin gateway path.
- Align `super-admin` response headers with or above storefront:
  - strict CSP
  - `frame-ancestors 'none'`
  - HSTS
  - `X-Content-Type-Options`
  - `Referrer-Policy`
  - `Permissions-Policy`
  - `poweredByHeader: false`
- Keep cookies `HttpOnly`, `Secure`, least-permissive `SameSite`, and scoped per surface/domain strategy.

### 5. Public Storefront Abuse Protection
- Replace in-memory rate limiting and brute-force tracking with Redis/Valkey-backed controls.
- Apply distributed throttling to:
  - login
  - forgot password
  - reset password
  - contact
  - newsletter
  - referral
  - review creation
  - booking creation
  - cart reservation
  - payment initialization
- Keep hCaptcha on anonymous high-risk flows and expand where abuse is likely.
- Expand fraud checks for:
  - IP velocity
  - session velocity
  - user velocity
  - promo abuse
  - repeated payment attempts
  - unusual retry patterns

### 6. Payment and Booking Integrity
- Keep Iyzipay hosted checkout to avoid direct card-data handling.
- Preserve HMAC callback validation and strengthen with:
  - replay detection
  - duplicate-callback protection
  - stricter idempotency keys
  - structured mismatch alerts
- Ensure payment callback side effects remain transaction-safe:
  - booking state
  - availability updates
  - cart cleanup
  - promo usage
  - loyalty
  - referral completion
- Alert on:
  - price mismatch
  - invalid callback signature
  - repeated callback replay
  - abnormal payment failure spikes

### 7. Secrets and Configuration Management
- Remove hardcoded keys from container definitions.
- Rotate the exposed public Google Maps key currently present in `super-admin` Docker config.
- Separate `production` and `staging` secrets fully.
- Keep secrets only in Coolify secret storage or equivalent protected secret store.
- Maintain a single audited environment-variable inventory for both apps.
- Mark which variables are:
  - runtime only
  - build + runtime
  - public
  - internal only
  - rotation-required

### 8. Health, Logging, and Monitoring
- Sanitize public health endpoints.
- Do not expose:
  - filesystem paths
  - internal gateway URLs
  - detailed storage topology
  - internal environment resolution details
- Create protected/internal diagnostics routes for detailed ops checks.
- Keep Sentry for application errors.
- Add structured `SecurityEvent` logging for:
  - auth success/failure
  - MFA events
  - rate-limit hits
  - privilege changes
  - callback anomalies
  - token replay attempts
  - suspicious admin actions
- Add alerting for:
  - admin gateway outage
  - auth spikes
  - failed backups
  - callback anomalies
  - privileged-role changes
  - repeated forbidden attempts

### 9. Infrastructure and Perimeter
- Immediate target: harden current `Coolify + Traefik + VPS` setup.
- Add host firewall rules to minimize exposed ports.
- Keep SSH tightly limited.
- Prepare future migration to:
  - Cloudflare Access for `super-admin` and Coolify
  - Cloudflare Tunnel for inbound reduction
  - Cloudflare WAF/rate limits for storefront
  - Cloudflare R2 for media
- Do not block current security hardening on the future Cloudflare move.

### 10. Backups and Recovery
- Run daily encrypted PostgreSQL backups.
- Back up uploaded media until R2 migration is complete and validated.
- Test restore into staging on a schedule.
- Define initial recovery objectives:
  - `RPO: 24h`
  - `RTO: 4h`
- Document restore steps and ownership.

### 11. DevSecOps Pipeline
- Add CI security gates for:
  - secret scanning
  - SAST
  - dependency/SCA scanning
  - container/image scanning
  - staging DAST
- Add security smoke verification to deployment workflow.
- Fail builds/releases on high or critical issues after baseline tuning.
- Track remediation SLA for high-risk findings.

---

## Public APIs, Interfaces, and Data Changes

### New or Revised Auth Flows
- `POST /api/auth/login`
  - password check
  - returns `mfa_required` when applicable
- `POST /api/staff/mfa/enroll`
- `POST /api/staff/mfa/verify`
- `POST /api/staff/mfa/recovery`
- `POST /api/staff/sessions/revoke`
- `POST /api/staff/sessions/revoke-all`

### New Persistence
- `StaffMfaFactor`
- `StaffSession` or equivalent revocation/session-state store
- `SecurityEvent`
- hashed verification/reset token storage

### Health and Diagnostics
- `GET /api/health`
  - public-safe summary only
- protected ops route for detailed dependency diagnostics

---

## Rollout Sequence
1. Immediate containment
- Remove hardcoded Maps key from `super-admin` Docker build/runtime config.
- Rotate the affected key.
- Sanitize both public health endpoints.
- Switch super-admin gateway to internal-only service URL usage.
- Bring super-admin headers to storefront parity.

2. Shared security foundation
- Add Redis/Valkey for shared rate limiting, brute-force protection, revocation support, and short-lived auth state.
- Add `SecurityEvent` schema and logging pipeline.
- Create separate staging environment and secrets.

3. Staff auth hardening
- Implement TOTP MFA and recovery codes.
- Add session revocation and session/device management.
- Add idle timeout and absolute timeout.
- Reduce raw token exposure.

4. Internal surface hardening
- Restrict strategic writes to `super-admin`.
- Reduce legacy storefront admin privileges and prepare redirects.
- Prepare Zero Trust enforcement model for future Cloudflare rollout.

5. Public flow hardening
- Move all high-risk throttles to distributed storage.
- Expand abuse protection and anomaly detection.
- Hash reset and verification tokens.

6. Payment hardening
- Strengthen callback replay/idempotency controls.
- Add anomaly alerting around payment state changes.

7. DevSecOps and operations
- Add CI security gates.
- Add backup verification and restore drills.
- Add incident runbooks.

8. Cloudflare readiness phase
- Reuse existing `cloudflare_plan.md` as the migration reference after owned-domain transition.
- Add Access, Tunnel, WAF, and R2 once the domain move is ready.

---

## Test Plan

### Unit Tests
- MFA secret generation and TOTP verification
- recovery-code consumption
- session expiry and revocation logic
- hashed token validation
- callback signature and replay logic
- health response redaction
- distributed rate-limit keying

### Integration Tests
- password login -> MFA challenge -> session issue
- revoke current session
- revoke all sessions
- password reset with hashed token
- email verification with hashed token
- super-admin internal auth exchange
- CSRF on privileged mutations
- payment callback duplicate/replay handling

### E2E Tests
- guest checkout
- registered-user checkout
- super-admin login with MFA
- super-admin role-gated actions
- force logout after session revocation
- staff invite/create/reset/onboarding
- payment success/failure paths
- restore smoke in staging

### Security Validation
- no hardcoded secrets in repo or container config
- DAST baseline on staging
- header/CSP verification for both apps
- auth and privileged action audit coverage
- rate-limit effectiveness validation
- backup restore success into staging

---

## Assumptions
- `super-admin` remains the main internal operating system.
- `storefront /admin` still exists temporarily but will shrink over time.
- staff auth remains local in this phase, with MFA now mandatory
- customer checkout remains `guest + account`
- current production edge remains `Coolify + Traefik`
- future architecture will incorporate `Cloudflare Access + Tunnel + WAF + R2`
- staging is available as a separate environment with a separate database
- the goal is strong production protection for PII and hosted-payment workflows, not formal certification in this phase
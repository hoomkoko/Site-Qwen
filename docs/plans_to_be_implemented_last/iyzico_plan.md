# Iyzico Production Payment Integration Plan

## Purpose

Move SeaLand Trip's Iyzico payment flow from development/sandbox readiness to production-grade operation.

The priority is payment integrity: the amount paid, booking records, promo discounts, callback handling, and customer confirmation must agree server-side.

## Scope

Affected areas:

- payment initialization
- payment callback route
- checkout flow
- booking creation and status transitions
- promo code validation
- production domain and SSL
- Iyzico merchant configuration
- payment observability and rollback

Out of scope:

- Adding a new payment provider
- Rebuilding checkout UI unless required for correctness
- Changing pricing strategy

## Current Baseline

Known project characteristics:

- Storefront has Iyzico integration code.
- Production readiness depends on a real HTTPS domain.
- `NEXT_PUBLIC_BASE_URL` must be correct before payment callbacks are approved.
- Callback integrity and server-side amount validation must be treated as critical.

## Non-Negotiable Rules

- Never trust client-submitted totals.
- Never mark a booking paid unless Iyzico confirms payment and server-side price validation passes.
- Promo codes must be validated server-side.
- Callback handling must be idempotent.
- Payment failures must not create misleading confirmed bookings.
- Sandbox and production credentials must never be mixed.

## Phase 1 - Domain and Environment Readiness

Tasks:

- Finalize production domain.
- Configure HTTPS.
- Set `NEXT_PUBLIC_BASE_URL` to the canonical domain.
- Confirm payment callback URL:

```text
https://sealandtrip.com/api/payments/callback
```

- Add required production environment variables in Coolify or the deployment platform.

Environment variables:

```env
IYZICO_API_KEY=
IYZICO_SECRET_KEY=
IYZICO_BASE_URL=https://api.iyzipay.com
IYZICO_CALLBACK_SECRET=
NEXT_PUBLIC_BASE_URL=https://sealandtrip.com
```

Acceptance:

- Callback URL is publicly reachable over HTTPS.
- Sandbox and production values are clearly separated.
- Production deploy does not contain sandbox API URL.

## Phase 2 - Payment Initialization Hardening

Tasks:

- Calculate checkout totals server-side.
- Validate tour availability, option selections, guest counts, and promo codes server-side.
- Generate a signed callback context or server-side payment session record.
- Avoid sending sensitive booking authority in unsigned callback parameters.
- Normalize customer identity fields required by Iyzico.
- Sanitize IP address values before sending them to Iyzico.

Acceptance:

- Client-side total manipulation cannot change the charged amount.
- Promo code rules are applied once and consistently.
- Payment initialization logs enough diagnostic context without leaking card data.

## Phase 3 - Callback Hardening

Tasks:

- Verify callback authenticity using Iyzico payment lookup and local signed state.
- Compare returned `paidPrice` and expected server-side total.
- Make callback idempotent by payment conversation ID or payment transaction ID.
- Update booking and payment records in one safe transaction where practical.
- Record mismatch events as issues, not successful bookings.
- Add safe customer-facing redirects for success and failure.

Acceptance:

- Replayed callbacks do not duplicate bookings or revenue.
- Price mismatch prevents paid confirmation.
- Failed callback states are visible in logs and operational data.

## Phase 4 - Booking and Revenue Consistency

Tasks:

- Ensure booking status, payment status, cancellation status, and revenue reporting use consistent semantics.
- Confirm dashboard and reporting use net revenue after cancellation where relevant.
- Ensure failed or mismatched payments do not inflate revenue metrics.
- Add audit logging for payment state changes where logging exists.

Acceptance:

- A paid booking has a traceable payment record.
- Failed, cancelled, and refunded bookings do not appear as successful net revenue.

## Phase 5 - Iyzico Merchant Application

Preparation checklist:

- Production domain is live.
- Terms and conditions page is visible.
- Privacy policy page is visible.
- Returns and refunds page is visible.
- Contact details are visible.
- TURSAB license information is visible where appropriate.
- Checkout flow is usable.
- Product/tour pricing is clear.

Merchant panel configuration:

- Production callback URL.
- Approved website domain.
- Supported currency.
- Required installment and 3D Secure settings.

Acceptance:

- Iyzico merchant account is approved.
- Production credentials are issued and stored securely.

## Phase 6 - Sandbox Test Matrix

Required tests:

- successful payment
- failed payment
- 3D Secure payment
- promo code payment
- price mismatch attempt
- duplicate callback
- expired or unavailable tour option
- invalid guest count
- callback when booking creation partially fails

Acceptance:

- Each scenario has expected booking and payment states.
- Logs identify failures clearly.
- No test exposes card or secret values.

## Phase 7 - Production Go-Live

Sequence:

1. Deploy callback hardening.
2. Deploy server-side pricing validation.
3. Configure production domain and HTTPS.
4. Complete Iyzico merchant approval.
5. Add production credentials.
6. Run a controlled low-value production transaction if allowed.
7. Verify booking confirmation, emails, and reporting.
8. Monitor logs for the first 48 hours.

Acceptance:

- Real payment creates exactly one paid booking.
- Customer receives correct success/failure state.
- Admin/revenue visibility matches the payment record.

## Monitoring

Track:

- payment initialization failures
- callback failures
- paid price mismatches
- duplicate callbacks
- booking creation failures after payment
- Iyzico API latency and errors
- conversion drop after go-live

## Rollback

Fast rollback:

```env
IYZICO_BASE_URL=https://sandbox-api.iyzipay.com
```

Operational rollback:

- Disable payment entry points if production payments are unsafe.
- Preserve booking/payment records for reconciliation.
- Do not delete failed or mismatched payment logs.

## Verification

Run:

```bash
npm run typecheck
npm run lint
npm run build
npm run test
```

Manual checks:

- checkout success
- checkout failure
- callback URL reachability
- promo code total consistency
- booking detail after payment
- customer email links
- admin reporting consistency

## Done Criteria

- Production credentials are configured securely.
- Callback handling is authenticated, idempotent, and price-validated.
- Server-side totals are authoritative.
- Sandbox test matrix is complete.
- Production payment smoke test passes.
- Rollback path is documented and available.

# ADR-05: Server Actions Return Discriminated Unions

- Status: Accepted
- Date: 2026-04-18

## Context

The app historically mixed redirects, silent catches, toasts, and implicit failures, which makes error handling inconsistent and hard to reason about.

## Decision

- Server actions should prefer discriminated-union results over throwing across the boundary.
- Shared helpers live in `src/lib/server-action-result.ts`.
- Redirect-based legacy flows are tolerated temporarily, but new non-redirect actions should use the shared result contract.

## Consequences

- UI layers can render predictable success and error states.
- Gateway errors are normalized instead of leaking through random exception paths.
- Actions become easier to test because they return structured outcomes.

## Repository notes

- Bookings actions now use `ServerActionResult`.
- Existing union-based actions in Reviews, Users & Access, and Settings already align with this decision.

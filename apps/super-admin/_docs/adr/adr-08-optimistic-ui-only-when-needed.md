# ADR-08: Optimistic UI Only When Needed

- Status: Accepted
- Date: 2026-04-18

## Context

Optimistic state is powerful but expensive. In an operations tool, correctness usually matters more than shaving a single round-trip.

## Decision

- Default to server round-trips and revalidation.
- Use optimistic state only when the interaction is cheap, reversible, and meaningfully improves flow.
- Every optimistic usage must be explicitly documented.

## Consequences

- Complex data races are less likely in bookings, publishing, and governance flows.
- Optimistic UI remains a deliberate exception instead of a silent default.
- Engineers can quickly audit where local speculative state exists.

## Repository notes

- `scripts/check-optimistic-usage.mjs` enforces documentation of every `useOptimistic()` call.
- The current allowlist lives in `adr-08-optimistic-allowlist.json`.

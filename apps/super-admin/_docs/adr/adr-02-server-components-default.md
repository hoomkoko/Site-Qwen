# ADR-02: Server Components by Default

- Status: Accepted
- Date: 2026-04-18

## Context

Super-admin surfaces are data-heavy and role-aware. Unnecessary client entry points increase hydration cost and make ownership boundaries harder to reason about.

## Decision

- `page.tsx` and `layout.tsx` entries stay server-first by default.
- Client code is pushed to leaf widgets that truly need browser-only interactivity.
- Error boundaries remain client components where Next.js requires them.

## Consequences

- Pages keep data loading close to the route boundary.
- Interactive concerns remain easier to test and isolate.
- Introducing a client route entry now requires an explicit architectural exception.

## Repository notes

- `scripts/check-client-boundaries.mjs` fails if a `page.tsx` or `layout.tsx` becomes a client entry point.

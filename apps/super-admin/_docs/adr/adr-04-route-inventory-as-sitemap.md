# ADR-04: `super-admin-route-inventory.ts` Is the Single Sitemap

- Status: Accepted
- Date: 2026-04-18

## Context

Navigation, command menu, breadcrumbs, and role gating drift when route labels and access rules are repeated in multiple files.

## Decision

- Route labels, descriptions, groups, shortcuts, and access checks live in `super-admin-route-inventory.ts`.
- Breadcrumbs are generated from helpers in the same module rather than a duplicate label map.
- Nav groups and command palette items are derived from the same inventory structures.

## Consequences

- Updating a route label or ownership boundary becomes a single-file change.
- Breadcrumb regressions are easier to catch with unit tests.
- Role logic continues to share the same surface identifiers used by navigation.

## Repository notes

- `buildSuperAdminBreadcrumbs()` is the breadcrumb entry point.
- `super-admin-route-inventory.test.ts` covers primary navigation and breadcrumb behavior.

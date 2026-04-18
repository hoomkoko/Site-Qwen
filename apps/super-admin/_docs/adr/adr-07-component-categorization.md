# ADR-07: Component Categorization by Ownership

- Status: Accepted
- Date: 2026-04-18

## Context

`components/workspace/` became a catch-all directory for primitives, forms, data widgets, and feature-specific components. That weakens ownership and raises refactor risk.

## Decision

- Organize reusable code under:
  - `components/ui/`
  - `components/forms/`
  - `components/data/`
  - `components/feature/<surface>/`
  - `components/shell/`
- Keep `components/workspace/` as a temporary compatibility layer only.

## Consequences

- Imports reveal ownership more clearly.
- Migration can happen incrementally without breaking the current app.
- New files should be added to the categorized directories first.

## Repository notes

- Transitional entry points now exist for `forms`, `data`, and selected `feature/*` surfaces.
- `components/workspace/README.md` documents the legacy layer and migration intent.

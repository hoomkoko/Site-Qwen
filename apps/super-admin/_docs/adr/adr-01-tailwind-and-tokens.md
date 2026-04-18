# ADR-01: Tailwind v4 + CSS Variables for Tokens

- Status: Accepted
- Date: 2026-04-18

## Context

The super-admin app still carries a large `globals.css` file, but the product direction requires a tokenized design system and a scalable styling pipeline.

## Decision

- Adopt Tailwind v4 tooling for utility generation.
- Keep CSS custom properties as the semantic token source of truth.
- Run a staged migration: existing CSS remains in place while new surfaces can consume Tailwind utilities and shared tokens immediately.

## Consequences

- We gain a forward-compatible styling toolchain without blocking the current UI.
- Token drift is reduced because Tailwind theme values resolve from the same CSS variables already used by the app shell.
- Full stylesheet decomposition remains a follow-up migration, not a prerequisite for shipping current work.

## Repository notes

- `postcss.config.mjs` enables `@tailwindcss/postcss`.
- `src/app/tailwind.css` exposes the token bridge and utility pipeline.

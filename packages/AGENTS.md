# AGENTS.md

## Scope
This file applies to `packages/**`.

## Shared-code rule
Shared packages must serve the whole product system, not one surface in isolation.

Do not introduce:
- storefront-only hacks in shared contracts
- admin-only hacks in shared UI without clear isolation
- duplicated product truth
- divergent enums / labels / status semantics across surfaces
- inconsistent validation rules between surfaces

## Preferred use
Put cross-surface truth here when appropriate:
- shared types and schemas
- shared design tokens
- shared UI primitives
- shared formatting / mapping helpers
- shared option / pricing / availability logic

## Review rule
When changing shared code, explicitly review likely effects on:
- `apps/storefront/`
- `super-admin/`

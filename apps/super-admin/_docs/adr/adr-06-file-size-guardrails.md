# ADR-06: File Size Guardrails

- Status: Accepted
- Date: 2026-04-18

## Context

The codebase still carries large legacy files from the pre-decomposition era. Without an explicit guardrail, those monoliths will keep growing.

## Decision

- `.tsx` files should stay at or below 400 lines.
- `.ts` files should stay at or below 600 lines.
- Any file above the limit must be listed with a reason in the ADR-06 exception registry until it is decomposed.

## Consequences

- New work is forced toward smaller ownership boundaries.
- Large legacy files become visible architectural debt instead of invisible drift.
- Exceptions are tracked deliberately rather than accepted silently.

## Repository notes

- `scripts/check-file-limits.mjs` enforces the rule.
- Exception inventory lives in `adr-06-file-size-exceptions.json`.

# ADR-09: Performance And Quality Bars

## Status
Accepted — 2026-04-19

## Context
Section `4.6 Performance & Quality Bars` in `SeaLand-SuperAdmin-Frontend-Transformation-Plan.md`
sets hard production expectations:

- Initial JS per route under `180 KB` gzipped.
- Web Vitals budgets: `LCP < 2.0s`, `INP < 200ms`, `CLS < 0.05`.
- Skeleton-first loading to reserve layout and protect CLS.
- Server-rendered route entries by default.
- `next/image` with explicit dimensions for media-heavy surfaces.

## Decision
We enforce ADR-09 with both runtime telemetry and CI guardrails:

1. Runtime web-vitals telemetry:
   - Captures `LCP`, `INP`, `CLS` in `SuperAdminTelemetryProvider`.
   - Emits `route_performance` events with `mode: web-vitals`.
   - Emits `action` event `performance_budget_exceeded` when over budget.

2. Build-time performance verification script:
   - `scripts/check-performance-bars.mjs` reads Next build manifests.
   - Computes gzipped client JS per tracked route.
   - Fails when route budget exceeds configured threshold.
   - Verifies loading skeleton files are present for tracked routes.
   - Enforces no raw `<img>` in governed media/preview files.

3. Governance configuration:
   - Machine-readable thresholds in:
     `./adr-09-performance-budgets.json`

## Consequences

- Quality bars become testable and fail-fast in CI.
- Performance regressions are visible in telemetry and budgets.
- Media workflows align with image sizing and loading best practices.


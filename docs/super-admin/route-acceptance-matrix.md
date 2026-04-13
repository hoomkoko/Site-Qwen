# Super Admin Route Acceptance Matrix

## Status Legend

- `implemented`: data-backed page with primary interactions in place
- `partial`: page exists but advanced workflow parity still pending

## Workspace

| Route | Status | Notes |
| --- | --- | --- |
| `/overview` | implemented | Control metrics, release queue, watchlist, audit pulse |

## Catalog

| Route | Status | Notes |
| --- | --- | --- |
| `/catalog/tours` | implemented | Saved views, column controls, quick actions, and multi-select batch status actions are active |
| `/catalog/tours/new` | implemented | Draft creation flow through Tour Studio form |
| `/catalog/tours/[tourId]` | implemented | 15-step rail, rich editor sections, release controls, and channel/QA workflows are active |
| `/catalog/tours/[tourId]/preview` | implemented | Preview surface active |
| `/catalog/options` | implemented | Tour-scoped option workspace with readiness and alerting |
| `/catalog/options/[optionId]` | implemented | Full editor coverage with option card, booking sidebar, and checkout summary previews |
| `/catalog/categories` | implemented | Taxonomy governance metrics and inventory list |
| `/catalog/destinations` | implemented | Destination ordering and visibility posture |
| `/catalog/locations` | implemented | Location metadata and assignment governance |

## Content & Media

| Route | Status | Notes |
| --- | --- | --- |
| `/content-media/library` | implemented | Review queue, duplicate controls, drag reorder board, and picker parity modal are active |
| `/content-media/reviews` | implemented | Moderation and trust metrics |

## Merchandising

| Route | Status | Notes |
| --- | --- | --- |
| `/merchandising/homepage` | implemented | Draft/live controls, readiness, publish, rollback |
| `/merchandising/collections` | implemented | Curated cohorts and quality-focused collection views |

## Pricing & Inventory

| Route | Status | Notes |
| --- | --- | --- |
| `/pricing-inventory/pricing-rules` | implemented | Rule CRUD + batch operations |
| `/pricing-inventory/availability` | implemented | Rolling availability posture by tour |

## Governance

| Route | Status | Notes |
| --- | --- | --- |
| `/governance/releases` | implemented | Lanes, queue actions, QA issue updates |
| `/governance/audit` | implemented | Feed, metrics, and dedicated before/after diff views are active |
| `/governance/roles` | implemented | Role matrix and recent assignments |
| `/governance/feature-flags` | implemented | Flag inventory and rollout posture |

## Settings

| Route | Status | Notes |
| --- | --- | --- |
| `/settings` | implemented | Environment + setting inventory + recent setting activity |

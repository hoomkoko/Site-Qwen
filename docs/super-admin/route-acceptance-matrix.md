# Super Admin Route Acceptance Matrix

Last updated: 2026-04-13

| Route | Scope | Acceptance target | Status |
| --- | --- | --- | --- |
| `/overview` | Workspace | Control posture snapshot with direct links to active lanes | Implemented |
| `/catalog/tours` | Catalog | Tour lifecycle, readiness, release action entry points | Implemented |
| `/catalog/options` | Catalog | Option-as-product workspace with edit + readiness surfaces | Implemented |
| `/catalog/categories` | Catalog | Category governance table and hygiene indicators | Implemented |
| `/catalog/destinations` | Catalog | Destination visibility/order governance | Implemented |
| `/catalog/locations` | Catalog | Location quality coverage and gaps | Implemented |
| `/content-media/library` | Content | Upload queue, review queue, duplicate watch, reorder (including drag-drop), usage | Implemented |
| `/content-media/reviews` | Content | Featured/social-proof curation controls | Implemented |
| `/merchandising/homepage` | Merchandising | Draft/live controls, publish/rollback, similar experience rules | Implemented |
| `/merchandising/collections` | Merchandising | Collection-level curation and watchlist surfaces | Implemented |
| `/pricing-inventory/pricing-rules` | Pricing | Persistent CRUD + batch policy actions | Implemented |
| `/pricing-inventory/availability` | Pricing | Availability posture with near-term slot indicators | Implemented |
| `/governance/releases` | Governance | Release lane, persistent releases, QA workflow, snapshot diffs | Implemented |
| `/governance/audit` | Governance | Activity feed with nested before/after diffs and quick filtering | Implemented |
| `/governance/roles` | Governance | Role and capability visibility | Implemented |
| `/governance/feature-flags` | Governance | Feature-flag policy controls and status | Implemented |
| `/settings` | Platform | Settings descriptors, source labels, change history | Implemented |

## Remaining acceptance deltas

- Run end-to-end Coolify deployment smoke for both apps on target environment.

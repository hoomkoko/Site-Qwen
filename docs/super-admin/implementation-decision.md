# Super Admin Implementation Decision

## Decision

Build forward on the existing monorepo split:

- keep `apps/storefront` as the production backend host, public storefront, and temporary operator-admin
- keep `apps/super-admin` as the dedicated strategic control-plane product
- use shared workspace packages for auth, validation, routes, domain types, and control-plane metadata

## Why this is the right model

- The repo already supports the target architecture with minimal disruption.
- `apps/super-admin` already exists and already uses shared auth and a gateway pattern.
- The existing Prisma schema and storefront APIs are sufficient for an initial working build.
- The highest-value change is improving control-plane UX and workflow structure without rewriting the backend.

## Reuse vs rebuild

### Reuse

- shared staff auth cookie and surface access
- current JWT/session model
- current capability middleware
- Prisma data model as the current source of truth
- storefront admin gateway endpoints
- gallery/media upload flow
- homepage publish/version/audit flow
- existing completeness and validation heuristics

### Rebuild or harden

- super-admin route structure
- shell and page templates
- strategic catalog list UX
- guided tour/options studio IA
- publish/audit abstractions exposed to super-admin
- control-plane domain contracts in shared packages

## Recommended target structure

```txt
apps/
  storefront/
  super-admin/
packages/
  auth/
  admin-sdk/
  catalog-types/
  validation/
  ui/
docs/
  super-admin/
```

## Backend impact

### Phase 1

- No backend rewrite.
- Continue to forward super-admin requests to `storefront`.
- Expand shared contracts and document endpoint responsibilities.

### Phase 2

- Add dedicated super-admin write endpoints where public/admin concerns are mixed today.
- Prioritize tours, options, releases, preview payloads, and audit diff responses.
- Status:
  - implemented for tours via `/api/admin/tours` and `/api/admin/tours/[id]`
  - internal clients now write through admin routes instead of public `/api/tours*`

### Phase 3

- Introduce generalized catalog draft/live/version/release services.
- Status:
  - initial generalized version store implemented via `CatalogEntityVersion`
  - tour and option writes now emit catalog version records
  - tour release actions now record `in_review`, `approved`, `scheduled`, and `published` versions

### Phase 4

- Enforce true draft/live behavior for tour and option authoring.
- Status:
  - `PUT /api/admin/tours/[id]` and option update routes now persist draft snapshots (version-first) instead of mutating live rows
  - publish now applies snapshots to live rows through a shared release engine
  - scheduled releases execute through `/api/admin/process-catalog-releases` and `/api/cron/catalog-releases`
  - rollback/apply-version is available via `/api/admin/catalog/versions/[versionId]/apply`
  - media (`GalleryImage`) and merchandising (`Homepage`) now emit catalog version records
  - strategic `/admin` tours/options/homepage/gallery routes now redirect to the super-admin app

## Schema impact

### Safe now

- Work with the current `Tour`, `TourOption`, `GalleryImage`, `AuditLog`, `HomepageVersion`, and `TourAvailability` models.

### Must add later

- persistent release/approval tables if version-only status tracking becomes insufficient
- persistent QA issue storage beyond computed feeds
- structured channel mapping model

### Implemented now

- `CatalogEntityVersion`
  - stores versioned snapshots for `Tour`, `TourOption`, `GalleryImage`, and `Homepage`
  - captures diff summary, status, change note, actor, publish timestamp, and schedule timestamp
  - supports release history queries for the super-admin release console
- control-plane contracts
  - `GET /api/admin/tours/[id]/compare` for draft-vs-live diff payloads
  - `GET /api/admin/catalog/qa-issues` for structured QA issue feeds
  - `POST /api/admin/catalog/releases/batch-approve` for release lane batch approvals
  - `GET /api/admin/pricing-rules` for pricing rule governance views

## Auth and RBAC decision

- Reuse shared cookie auth now.
- Keep capability-based checks as the enforcement model.
- Introduce super-admin-specific route visibility and action gating in `apps/super-admin`.
- Do not create a separate auth stack unless staff identity needs diverge materially.

## Migration plan

1. Expand `apps/super-admin` shell and route map.
2. Move tours and options workflows into super-admin first.
3. Keep legacy `/admin` tours/options usable only as fallback during rollout.
4. Move homepage/merchandising, release, audit, roles, and feature flags into super-admin.
5. Leave daily ops workflows in `storefront /admin` until a separate operator-admin exists.
6. Add draft/live/versioning for catalog entities before deprecating the legacy editor.
7. Retire strategic editing routes from legacy `/admin` by redirecting to super-admin.

## Risks and mitigations

- Risk: live-table mutation still exposes the storefront to draft instability.
  - Mitigation: draft snapshot saves now bypass live row mutation; only publish paths apply to live.
- Risk: duplicated validation between storefront admin and super-admin.
  - Mitigation: move rules into shared contracts and keep super-admin writing through the gateway.
- Risk: route sprawl between old and new admin surfaces.
  - Mitigation: make super-admin navigation authoritative for strategic work and keep `/admin` scoped to operations.

## Immediate implementation call

- Proceed with `apps/super-admin` as the primary strategic control-plane app.
- Expand shared packages just enough to standardize routes, statuses, validation, and domain contracts.
- Implement the first vertical slice on top of the existing gateway instead of waiting for a full backend rewrite.

## Post-migration completion criteria

- Strategic create/edit/publish workflows for tours, options, homepage, and media are run only from super-admin.
- Legacy `/admin` strategic routes are redirect-only and no longer own strategic write flows.
- Release, QA, and audit surfaces expose enough context to approve/publish without leaving super-admin.
- Draft/live/version flows are verifiably safe through integration checklist runs in:
  - `docs/super-admin/integration-verification-checklist.md`
- Owner team confirms a full sprint of strategic catalog operations without fallback to legacy `/admin`.

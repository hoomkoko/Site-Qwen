# Super Admin Repo Audit

## Current architecture summary

- The repo is already a monorepo with `apps/*` and `packages/*` workspaces.
- `apps/storefront` is the primary production application.
  - It contains the public storefront, the current `/admin` operator surface, Prisma schema and migrations, auth/session logic, and nearly all real backend APIs.
  - It also contains mature admin feature modules for tours, tour options, homepage, destinations, locations, audit logs, roles, and feature flags.
- `apps/super-admin` already exists as a separate Next.js app.
  - It uses shared workspace packages from `packages/*`.
  - It authenticates through the same staff cookie and forwards requests to the storefront-admin gateway.
  - It currently implements a partial control-plane shell plus overview, catalog, tour studio, options workspace, merchandising, release, and audit pages.
  - Most of its data comes from the real storefront APIs, but some release/audit data is still mocked or derived client-side.
- Shared packages already exist:
  - `packages/auth`: shared staff cookie and surface access helpers.
  - `packages/admin-sdk`: lightweight admin route/navigation/types package.
  - `packages/catalog-types`: currently minimal catalog entity descriptors.
  - `packages/validation`: shared staff login and current super-admin studio schemas.
  - `packages/ui`: minimal shared React primitives.

## Storefront app findings

### Current admin surface

- The existing `/admin` area inside `apps/storefront` is effectively the operator-admin plus legacy strategic admin.
- It includes:
  - tours list and tour editor
  - tour options list/editor
  - homepage editor with preview, publish, rollback, and version history
  - gallery/media library
  - destinations, locations, categories
  - audit logs
  - roles and feature flags
  - jobs, bookings, messages, reviews, posts, newsletter, settings

### Auth and RBAC

- Auth lives in `apps/storefront/src/lib/auth.ts`.
- Shared staff cookie settings are already extracted to `packages/auth`.
- Roles currently come from Prisma `Role` enum:
  - `ADMIN`
  - `SUPER_ADMIN`
  - `EDITOR`
  - `OPERATIONS_MANAGER`
  - `SUPPORT_AGENT`
  - `FINANCE_VIEWER`
  - `CONTENT_MANAGER`
- Capability checks live in `apps/storefront/src/features/admin/shared/utils/permissions.ts`.
- Sensitive admin APIs use `requireAdminCapability(...)`.
- `apps/super-admin` already reuses the shared staff cookie and calls `/api/auth/login` and `/api/auth/me`.

### API shape and gateway pattern

- `apps/super-admin` does not talk to the database directly.
- It forwards authenticated requests to `apps/storefront` through `fetchAdminGateway(...)`.
- This is the correct direction and should be retained.
- Current useful endpoints already available in `storefront`:
  - `/api/auth/login`
  - `/api/auth/me`
  - `/api/admin/tours`
  - `/api/tours`
  - `/api/tours/[id]`
  - `/api/admin/tours/[id]/options`
  - `/api/admin/tours/[id]/options/[optionId]`
  - `/api/admin/homepage`
  - `/api/admin/homepage/publish`
  - `/api/admin/homepage/rollback`
  - `/api/admin/audit-logs`
  - category, destination, location, gallery, reviews, roles, feature flag endpoints

### Shared admin UI and editor primitives

- The storefront admin already has reusable editor patterns worth reusing conceptually:
  - `AdminEditorShell`
  - `AdminCollapsibleSections`
  - `AdminStickySaveBar`
  - `AdminValidationSummary`
  - `AdminMediaPicker` and `AdminMediaMultiPicker`
  - `AdminUploadQueue`
  - `AdminDiffPreview`
  - `AdminChangeHistoryPanel`
  - `AdminEntityCompleteness`
- The current super-admin app has started its own visual system and shell instead of reusing these directly.
- That is acceptable, but the validation rules and workflow conventions should stay aligned.

## Data model and schema findings

### Existing strong foundations

- Prisma already contains core catalog and governance tables:
  - `Tour`
  - `TourOption`
  - `TourCategory`
  - `TourLocation`
  - `Destination`
  - `GalleryImage`
  - `AuditLog`
  - `AdminJobRun`
  - `HomepageVersion`
  - `FeatureFlag`
  - `TourAvailability`
- `Tour` already stores large structured JSON blocks for:
  - itinerary
  - booking questions
  - add-ons
  - guide info
  - meeting info
  - tour content
  - duration params
- `TourOption` already supports:
  - default/popular flags
  - pricing basics
  - language and schedule arrays
  - meeting override JSON
  - pricing tiers JSON

### Current schema gaps for full super-admin control plane

- No generalized draft/live/version table exists for tours or tour options.
- No generalized release entity or scheduled publish table exists.
- No structured approval workflow exists for catalog entities.
- No entity-level lock/presence model exists.
- No first-class media usage graph exists beyond URL inference and gallery records.
- No explicit channel mapping model exists for tours/options.
- No dedicated publish-note / rollback / release-owner model exists for tours/options.
- No dedicated completeness snapshot or QA issue table exists; completeness is derived at read time.

## Publish, versioning, and audit findings

### What exists now

- Homepage has the strongest publish workflow today.
  - Draft snapshot is stored in site settings.
  - Live snapshot is read from current site settings and featured entities.
  - Publish creates a `HomepageVersion`.
  - Rollback creates a new version entry.
  - Publish blockers are evaluated before publish.
  - Audit logs are recorded for publish and rollback.
- Tour and option changes currently save directly onto live tables.
  - Status changes exist, but there is no independent draft/live split.
  - Storefront read APIs can return records that were just updated in-place.
- Audit logging exists and is used broadly, but not all mutations record before/after structured diffs.

### Dangerous coupling identified

- `apps/super-admin` updates tours through `/api/tours/[id]`, which is also the public detail route for reads.
- This route is protected for `PUT`, but it still mixes public read and admin write concerns on one endpoint.
- Tour and option updates currently mutate the live catalog tables directly.
- The storefront reads from those same catalog tables, so draft-state isolation is incomplete.

## Media findings

- The repo already has a gallery/media system:
  - `GalleryImage` table
  - gallery CRUD endpoints
  - admin upload queue
  - media picker and multi-picker
  - inferred usage mapping across homepage/posts/tours
- Upload flow currently goes through `/api/upload` then stores metadata through `/api/gallery`.
- This is good enough for a foundation, but it is still library-oriented rather than a full control-plane media system.

## Reuse vs rebuild decisions

### Reuse safely

- Monorepo structure with `apps/storefront` and `apps/super-admin`
- Shared staff auth cookie model in `packages/auth`
- Storefront API gateway pattern from `apps/super-admin`
- Prisma schema and migrations as the current source of truth
- Existing admin capability checks and role mapping
- Existing gallery/media backend and upload flow
- Existing homepage draft/publish/rollback implementation
- Existing audit log table and APIs
- Existing tour and option API endpoints
- Existing editor concepts and completeness heuristics from storefront admin

### Rebuild or extract gradually

- Super-admin navigation and route map
- Super-admin page architecture and product-specific layout primitives
- Tour control-plane list experience
- Tour Editor Studio information architecture
- Tour Options Studio dedicated surface
- Shared route descriptors and control-plane metadata in packages
- Draft/live/publish abstractions for catalog entities
- Structured QA/release state helpers

## Recommended app structure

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

- Keep `apps/storefront` as the operational app plus current backend host.
- Keep `apps/super-admin` as the separate strategic control-plane UI.
- Treat the current `/admin` in `storefront` as operator-admin plus legacy admin during migration.

## Backend/API impact

- Short term:
  - Continue to use storefront as the Admin Gateway/BFF for super-admin.
  - Add or expand contract-safe endpoints for super-admin instead of browser-scattered logic.
- Medium term:
  - Split public read routes from staff write routes for tours.
  - Add dedicated super-admin release endpoints for tours/options.
  - Add dedicated preview payload generation endpoints.
- Recommended future API areas:
  - `/api/admin/super-admin/tours/*`
  - `/api/admin/super-admin/options/*`
  - `/api/admin/super-admin/releases/*`
  - `/api/admin/super-admin/media/*`

## Schema impact

- Immediate schema change is not required to improve the UI shell and first vertical slice.
- Required next-wave schema additions for production-grade publish safety:
  - `CatalogEntityVersion`
  - `CatalogRelease`
  - `CatalogApproval`
  - `CatalogQaIssue`
  - `CatalogChangeNote`
  - `ChannelMapping`
  - optional `EditorPresenceLock`

## Auth/RBAC impact

- Reuse the shared staff cookie and current JWT/session approach.
- Reuse current capability middleware immediately.
- Expand role/capability vocabulary for the super-admin product surface:
  - merchandiser
  - catalog manager
  - QA manager
  - pricing manager
  - read-only auditor
- Preserve compatibility with current Prisma `Role` enum until a dedicated permission table exists.

## Risks

- Tour and option writes still mutate live entities directly.
- Publish safety is currently much stronger for homepage than for catalog.
- Some super-admin pages still depend on derived or mocked release data.
- The new super-admin app currently has route and shell gaps relative to the master plan.
- There is duplication risk if storefront admin editor logic and super-admin editor logic diverge without shared validation/contracts.

## Migration summary

1. Keep backend ownership in `storefront`.
2. Expand `super-admin` into the new strategic surface.
3. Move catalog, options, merchandising, release, and governance workflows into `super-admin`.
4. Keep bookings, jobs, messages, and day-to-day support workflows in the old `/admin` during transition.
5. Add catalog draft/live/versioning behind the gateway before declaring the migration complete.

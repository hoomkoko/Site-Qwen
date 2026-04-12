# Super Admin API Contracts

## Auth and session

### `POST /api/auth/login`

- Used by `apps/super-admin` login.
- Returns staff user and token.
- Super-admin must still gate allowed roles locally and server-side.

### `GET /api/auth/me`

- Used by `apps/super-admin` protected shell.
- Returns current authenticated staff user.

## Tours

### `GET /api/admin/tours`

- Purpose: strategic tour index list.
- Current fields already useful:
  - title
  - status
  - category
  - location
  - pricing
  - counts
  - derived completeness
- Recommended next additions:
  - owner
  - publish status
  - scheduled release
  - unpublished changes
  - channel mapping status

### `GET /api/tours/[id]`

- Public read-only detail route.
- Used by storefront PDP surfaces.

### `GET /api/admin/tours/[id]`

- Purpose: super-admin tour studio hydration.
- Returns:
  - full tour detail
  - latest draft snapshot overlay (when unpublished edits exist)
  - related options
  - reviews
  - recent catalog versions for the tour and child options

### `GET /api/admin/tours/[id]/compare`

- Purpose: compare latest draft snapshot against latest published/live snapshot.
- Returns:
  - `changedFields`
  - `hasDraftChanges`
  - draft and live version metadata
  - draft and live snapshots for diff rendering

### `POST /api/admin/tours`

- Purpose: create tour draft through the admin surface.
- Side effects:
  - creates live placeholder row with `status=draft`
  - creates draft `CatalogEntityVersion`
  - records audit metadata

### `PUT /api/admin/tours/[id]`

- Purpose: save tour draft snapshot without mutating live storefront rows.
- Side effects:
  - creates draft `CatalogEntityVersion`
  - records before/after audit payload

### `DELETE /api/admin/tours/[id]`

- Purpose: remove a tour through the admin surface only.
- Side effects:
  - writes an archived catalog version before delete
  - records audit metadata

### `GET /api/admin/tours/[id]/versions`

- Purpose: fetch version history for one tour, optionally including option child versions.

### `POST /api/admin/tours/[id]/release`

- Purpose: server-side release orchestration for tours.
- Supported actions:
  - `submit`
  - `approve`
  - `schedule`
  - `publish`
- Side effects:
  - emits release-state catalog versions
  - upserts persistent `CatalogRelease` entities
  - appends persistent `CatalogReleaseApproval` decisions
  - records audit event
  - for `publish`, applies latest draft snapshots to live `Tour`/`TourOption` rows

### `POST /api/admin/catalog/versions/[versionId]/apply`

- Purpose: apply a historical tour/option version as the active draft baseline (rollback-to-draft).
- Side effects:
  - creates new draft `CatalogEntityVersion` with `rolledBackFromVersion`
  - records audit metadata

## Tour options

### `GET /api/admin/tours/[id]/options`

- Current option list contract for one tour.

### `GET /api/admin/tours/[id]/options/[optionId]`

- Current option detail contract.

### `GET /api/admin/tours/[id]/options/[optionId]/compare`

- Purpose: compare latest option draft snapshot against latest published/live snapshot.
- Returns:
  - `changedFields`
  - `hasDraftChanges`
  - draft and live version metadata
  - option draft/live snapshots for diff rendering

### `POST /api/admin/tours/[id]/options`

- Current option create contract.
- Side effects:
  - creates live placeholder option row with `status=draft`
  - creates draft `CatalogEntityVersion`
  - records audit metadata

### `PUT /api/admin/tours/[id]/options/[optionId]`

- Current option draft-save contract.
- Side effects:
  - creates draft `CatalogEntityVersion`
  - records before/after audit metadata

### `DELETE /api/admin/tours/[id]/options/[optionId]`

- Current option archive-to-draft contract.
- Side effects:
  - creates archived `CatalogEntityVersion`
  - records audit metadata
  - live removal happens on publish execution

## Homepage / merchandising

### `GET /api/admin/homepage`

- Returns live + draft + versions.
- This is the best existing release-safe contract in the repo.

### `POST /api/admin/homepage`

- Saves draft homepage state.

### `POST /api/admin/homepage/publish`

- Validates readiness, publishes, versions, audits.
- Side effects:
  - writes `HomepageVersion`
  - writes published `CatalogEntityVersion` (`entityType=Homepage`)

### `POST /api/admin/homepage/rollback`

- Restores selected version and records rollback.
- Side effects:
  - writes rollback `HomepageVersion`
  - writes rollback `CatalogEntityVersion` (`entityType=Homepage`)

## Audit

### `GET /api/admin/audit-logs`

- Returns audit log list with filters and pagination.
- Recommended next addition:
  - structured before/after diff projection for catalog entities

## Media

### `GET /api/gallery`

- Shared gallery library list.

### `POST /api/gallery`

- Stores gallery metadata after upload.

### `PUT /api/gallery/[id]`

- Updates alt/category/metadata.
- Side effects:
  - creates `CatalogEntityVersion` (`entityType=GalleryImage`)

### `DELETE /api/gallery/[id]`

- Archives or deletes media depending on path/source.
- Side effects:
  - creates archived `CatalogEntityVersion` (`entityType=GalleryImage`)

### `POST /api/upload`

- Current upload endpoint for file transport.

## Governance / master data

- categories, destinations, locations, roles, feature flags, and reviews already expose usable endpoints in storefront.
- Recommended approach:
  - keep super-admin consuming those through the gateway
  - add dedicated control-plane wrappers only when workflows materially diverge

### `GET /api/admin/pricing-rules`

- Purpose: pricing-rule governance inventory for super-admin.
- Returns:
  - scoped rule list (global and tour-specific)
  - multiplier, priority, date window, and constraint metadata
  - counts for active, global, tour-scoped, and expiring rules

### `POST /api/admin/pricing-rules`

- Purpose: create pricing rules from super-admin authoring workflows.

### `PATCH /api/admin/pricing-rules`

- Purpose: batch pricing operations.
- Supported actions:
  - `activate`
  - `deactivate`
  - `set-priority`
  - `delete`

### `PATCH /api/admin/pricing-rules/[ruleId]`

- Purpose: edit single pricing rule attributes.

### `DELETE /api/admin/pricing-rules/[ruleId]`

- Purpose: remove one pricing rule.

### `GET /api/admin/catalog/qa-issues`

- Purpose: structured QA issue feed across tours and options with persistent workflow state.
- Returns:
  - blocker/warning issues by entity, section, and message
  - issue status (`open`, `acknowledged`, `resolved`, `ignored`)
  - aggregate counts including status buckets
- Side effects:
  - recomputes QA checks
  - upserts `CatalogQaIssue`
  - auto-resolves stale open/acknowledged issues no longer present in recompute

### `PATCH /api/admin/catalog/qa-issues/[issueId]`

- Purpose: update persistent QA workflow state.
- Supports:
  - status transitions (`open`, `acknowledged`, `resolved`, `ignored`)
  - optional resolution note

### `POST /api/admin/catalog/releases/batch-approve`

- Purpose: approve release-candidate version records in bulk.
- Request:
  - `versionIds: string[]`
  - optional `changeNote`
- Side effects:
  - updates eligible version records to `approved`
  - upserts/updates persistent `CatalogRelease` rows per approved version
  - appends persistent `CatalogReleaseApproval` decision entries
  - records audit metadata

### `GET /api/admin/catalog/releases`

- Purpose: list persistent release entities and recent approval decisions.
- Returns:
  - release status, sourceVersionId, schedule/publish timestamps
  - embedded recent approval decisions

### `POST /api/admin/catalog/releases/[releaseId]/approvals`

- Purpose: append a release approval decision and optionally transition release status.
- Supports decisions:
  - `submitted`
  - `approved`
  - `scheduled`
  - `published`
  - `rejected`
  - `cancelled`
  - `failed`

### `GET /api/admin/catalog/channel-mappings`

- Purpose: query structured channel mappings for tours/options.

### `POST /api/admin/catalog/channel-mappings`

- Purpose: create channel mapping records.
- Fields:
  - `entityType`, `entityId`, `channelCode`, `externalRef`
  - optional `parentEntityId`, `mappingStatus`, `readiness`, `notes`, `attributes`

### `PATCH /api/admin/catalog/channel-mappings/[mappingId]`

- Purpose: update channel mapping status/details.

### `DELETE /api/admin/catalog/channel-mappings/[mappingId]`

- Purpose: remove channel mapping records.

## Implemented foundation contracts

### `GET /api/admin/catalog/versions`

- Purpose: list recent catalog version records across entities.
- Useful for:
  - governance release queue
  - recent publish/schedule/in-review packages

### `POST /api/admin/process-catalog-releases`

- Purpose: run due scheduled catalog releases from the admin jobs surface.
- Side effects:
  - executes scheduled persistent `CatalogRelease` entities first
  - preserves fallback execution for legacy scheduled versions without release entities
  - applies tour/option snapshots to live rows
  - updates scheduled versions/releases to published (or failed on error)
  - appends release approval events for scheduled execution
  - records `AdminJobRun` and audit metadata

### `POST /api/cron/catalog-releases`

- Purpose: cron-safe scheduled release executor.
- Auth: `Authorization: Bearer ${CRON_SECRET}`.

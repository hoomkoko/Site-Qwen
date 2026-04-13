# Super Admin Sprint Backlog

## Completed

- Draft/live snapshot persistence for tours and options (`CatalogEntityVersion`).
- Publish/schedule/release execution and cron processing.
- Rollback/apply-version endpoint and studio actions.
- Data-backed super-admin routes for taxonomy, media, pricing, governance, and settings.
- Release lane enhancements:
  - batch approval action
  - scheduled release run action
  - structured QA issue feed
- Draft-vs-live compare contracts for tours and options.
- Persistent release and approval entities (`CatalogRelease`, `CatalogReleaseApproval`).
- Persistent QA issue workflow model (`CatalogQaIssue`).
- Channel mapping CRUD/readiness model (`CatalogChannelMapping`).
- Media workflow expansion:
  - upload queue in super-admin
  - usage graph across tour/post/homepage surfaces
  - reorder board for prioritized inventory
- Pricing workflow expansion:
  - create/edit pricing rules from super-admin
  - batch rule operations
- Homepage similar experience rules authoring and snapshot persistence.
- Release and audit diff previews in super-admin governance lanes.
- Drag-and-drop media ordering parity in the library board.
- Audit quick filters (surface/target/actor/diff-only) and quick-view shortcuts.
- Nested path diff rendering for release and audit snapshot payloads.
- Pricing simulation sandbox with margin impact preview.
- Option-side rollback compare workspace with side-by-side values.

## Next sprint priorities

1. Saved filter presets for governance lanes (releases + audit).
2. Coolify deployment smoke verification and release checklist automation.
3. Production telemetry for release/audit actions (latency + failure buckets).

## After next sprint

1. Approvals model hardening (single vs two-step vs domain approval).
2. Operator-admin app split planning and cutover strategy.
3. Search/recommendation refresh hooks after publish for broader pipeline completeness.

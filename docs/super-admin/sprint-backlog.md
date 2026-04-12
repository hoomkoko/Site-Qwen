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

## Next sprint priorities

1. Add persistent release/approval entities (if version-status-only is no longer sufficient).
2. Add persistent QA issue model with workflow states (new, acknowledged, resolved).
3. Add channel mapping CRUD contracts and readiness scoring.
4. Expand media workflows:
   - upload queue in super-admin
   - usage graph across tour/option/homepage entities
5. Expand pricing workflows:
   - create/edit pricing rules from super-admin
   - batch rule operations

## After next sprint

1. Approvals model hardening (single vs two-step vs domain approval).
2. Operator-admin app split planning and cutover strategy.
3. Search/recommendation refresh hooks after publish for broader pipeline completeness.


# Super Admin Phase Remediation TODO

Last updated: 2026-04-13

## Phase 1-4 (Foundations + Shell)

- [x] Gateway-backed workspace shell
- [x] Role-aware navigation and route inventory
- [x] Baseline docs (`delivery-plan`, `route-map`, `permissions-matrix`)

## Phase 5-6 (Catalog + Options)

- [x] Tour workspace with release actions
- [x] Option studio with persistent create/update flows
- [x] Persistent QA issue model and status workflow
- [x] Channel mapping persistence and update flows
- [x] Add richer option-side rollback diff view

## Phase 7 (Media + Merchandising)

- [x] Media upload queue
- [x] Media review and archive/restore actions
- [x] Media reorder board (top inventory set)
- [x] Media usage graph (tour/post/homepage usage surfaces)
- [x] Homepage draft/live controls with publish + rollback
- [x] Similar experience rules authoring + persistence in homepage snapshot
- [x] Add drag-and-drop reorder parity

## Phase 8 (Release + Audit + Governance)

- [x] Persistent release/approval entities surfaced in release lane
- [x] Release diff preview from catalog version snapshots
- [x] Audit activity feed
- [x] Audit before/after field diff rendering when metadata is available
- [x] Expand audit filtering controls inside super-admin UI

## Phase 9 (Pricing + Availability)

- [x] Pricing rule create/edit/delete/batch actions
- [x] Availability workspace and slot status summary
- [x] Add rule simulation sandbox with projected margin output

## Cross-phase Verification

- [x] Run full monorepo lint + typecheck + test after remediation merge
- [ ] Refresh deployment smoke test in Coolify for both `storefront` and `super-admin`

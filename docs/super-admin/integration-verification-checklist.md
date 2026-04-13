# Super Admin Integration Verification Checklist

## Automation Coverage

- [x] Deploy workflows trigger smoke verifier (`scripts/super-admin-smoke.mjs`) after Coolify webhooks.
- [x] Smoke verifier checks super-admin/storefront health and authenticated gateway reads when smoke credentials are configured.

## Publish Pipeline Validation

- [ ] Tour draft -> submit -> approve -> publish updates live tour payload.
- [ ] Option draft metadata and core commercial fields publish correctly.
- [ ] Homepage draft -> publish updates live homepage snapshot.
- [ ] Rollback restores target version for homepage and writes audit/version records.

## Cache and Surface Refresh

- [x] Super-admin routes revalidate after tour save/publish actions.
- [x] Super-admin routes revalidate after option save/publish actions.
- [x] Homepage control routes revalidate after draft save/publish/rollback.
- [ ] Storefront surfaces consuming published catalog data reflect updates post-publish.

## Governance and Safety

- [ ] QA blockers prevent publish actions where expected.
- [x] Release and audit pages show corresponding lifecycle transitions.
- [x] Audit feed entries with `before/after` metadata render field-level diffs correctly.
- [x] Persistent release rows render before/after diffs from source versions or release metadata.
- [x] Channel mappings persist and are visible in both tour and option editors.
- [x] Editor session presence endpoints remain healthy during concurrent edits.

## Media and Merchandising Completion

- [x] Media library drag reorder updates gallery `orderIndex` values in API responses.
- [x] Media picker parity modal produces correct single and multi URL payloads for editor targets.
- [x] Homepage similar-experience rules persist and round-trip through draft save + reload.

## Command Verification

- [x] `npm run lint --workspace @sealand/super-admin`
- [x] `npm run typecheck --workspace @sealand/super-admin`
- [x] `npm run build --workspace @sealand/super-admin`
- [x] `npm run typecheck --workspace @sealand/storefront`
- [x] `npm run lint --workspace @sealand/storefront` (warnings acceptable, no errors)
- [x] `npm run build --workspace @sealand/storefront`
- [x] `npm run typecheck --workspace @sealand/validation`
- [x] `npm test --workspace @sealand/validation`

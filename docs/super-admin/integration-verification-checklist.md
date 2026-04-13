# Super Admin Integration Verification Checklist

## Publish Pipeline Validation

- [ ] Tour draft -> submit -> approve -> publish updates live tour payload.
- [ ] Option draft metadata and core commercial fields publish correctly.
- [ ] Homepage draft -> publish updates live homepage snapshot.
- [ ] Rollback restores target version for homepage and writes audit/version records.

## Cache and Surface Refresh

- [ ] Super-admin routes revalidate after tour save/publish actions.
- [ ] Super-admin routes revalidate after option save/publish actions.
- [ ] Homepage control routes revalidate after draft save/publish/rollback.
- [ ] Storefront surfaces consuming published catalog data reflect updates post-publish.

## Governance and Safety

- [ ] QA blockers prevent publish actions where expected.
- [ ] Release and audit pages show corresponding lifecycle transitions.
- [ ] Audit feed entries with `before/after` metadata render field-level diffs correctly.
- [ ] Persistent release rows render before/after diffs from source versions or release metadata.
- [ ] Channel mappings persist and are visible in both tour and option editors.
- [ ] Editor session presence endpoints remain healthy during concurrent edits.

## Media and Merchandising Completion

- [ ] Media library drag reorder updates gallery `orderIndex` values in API responses.
- [ ] Media picker parity modal produces correct single and multi URL payloads for editor targets.
- [ ] Homepage similar-experience rules persist and round-trip through draft save + reload.

## Command Verification

- [ ] `npm run lint --workspace @sealand/super-admin`
- [ ] `npm run typecheck --workspace @sealand/super-admin`
- [ ] `npm run build --workspace @sealand/super-admin`
- [ ] `npm run typecheck --workspace @sealand/storefront`
- [ ] `npm run lint --workspace @sealand/storefront` (warnings acceptable, no errors)
- [ ] `npm run build --workspace @sealand/storefront`
- [ ] `npm run typecheck --workspace @sealand/validation`
- [ ] `npm test --workspace @sealand/validation`

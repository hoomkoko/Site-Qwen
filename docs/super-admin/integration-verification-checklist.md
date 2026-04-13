# Super Admin Integration Verification Checklist

Last updated: 2026-04-13

## 1. Build and type safety

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] `npm run test`

## 2. Catalog + release integration

- [ ] Create/edit a tour and confirm version entity is recorded
- [ ] Submit/approve/schedule/publish from `/governance/releases`
- [ ] Confirm persistent release row appears with snapshot diff preview
- [ ] Confirm QA issue state updates from release page persist

## 3. Media + merchandising integration

- [ ] Upload assets from `/content-media/library` queue
- [ ] Update review status/notes and verify persistence after refresh
- [ ] Reorder top assets and verify order remains after refresh
- [ ] Confirm usage graph surfaces (tour/post/homepage) are populated for used assets
- [ ] Save homepage draft changes including similar experience rules
- [ ] Publish and rollback homepage; verify versions and readiness update

## 4. Governance + audit integration

- [ ] Perform an auditable action (tour save, release action, homepage save)
- [ ] Confirm `/governance/audit` shows the event
- [ ] Confirm before/after diff fields render when metadata is present

## 5. Deployment smoke

- [ ] Build `@sealand/super-admin` in Docker context
- [ ] Build `@sealand/storefront` in Docker context
- [ ] Validate no TypeScript errors in Coolify build logs
- [ ] Verify core routes load after deployment

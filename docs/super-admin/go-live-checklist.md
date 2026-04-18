# Super Admin Go-Live Checklist

## Source Gates

- [ ] `npm run lint --workspace @sealand/super-admin`
- [ ] `npm run test --workspace @sealand/super-admin`
- [ ] `npm run build --workspace @sealand/super-admin`
- [ ] `npm run lint --workspace @sealand/storefront`
- [ ] `npm run build --workspace @sealand/storefront`

## Data And Schema

- [ ] Database schema is migrated for the latest super-admin/storefront changes.
- [ ] Prisma client is regenerated after schema changes.
- [ ] Admin gateway points at the intended environment.

## Canonical Route Surface

- [ ] Primary navigation matches `/dashboard`, `/tours`, `/homepage`, `/media`, `/taxonomy/*`, `/bookings`, `/reporting`, `/users-access`, `/reviews`, `/settings`.
- [ ] Compatibility redirects are still functioning where required.
- [ ] No fake-functional legacy pages remain in primary IA.

## Operational Workflows

- [ ] Tour create/edit/publish verified in the target environment.
- [ ] Homepage draft/publish/rollback verified in the target environment.
- [ ] Media upload and replacement verified in the target environment.
- [ ] Booking triage actions verified in the target environment.
- [ ] User invite/create/role/suspend/reactivate verified in the target environment.
- [ ] Review moderation verified in the target environment.

## Reporting And Trust

- [ ] Net revenue after cancellation aligns with finance expectations.
- [ ] Funnel definitions are aligned with product/analytics definitions.
- [ ] Preview surfaces are trusted by stakeholders for PDP/cart/checkout checks.

## Signoff

- [ ] Product owner signoff
- [ ] Operations signoff
- [ ] Governance/admin signoff
- [ ] Rollback owner identified

# Super Admin Permissions Matrix

## Current capability source

- Capability checks are enforced in storefront APIs via:
  - `requireAdminCapability(...)`
  - `requireAdmin()`
- Role-to-capability matrix source:
  - `apps/storefront/src/features/admin/shared/utils/permissions.ts`

## High-signal capability coverage

| Domain | Capability | Typical routes |
| --- | --- | --- |
| Tours/Options | `tours:read`, `tours:write` | `/api/admin/tours*`, release actions, compare endpoints |
| Taxonomy | `taxonomy:manage` | `/api/destinations*`, `/api/locations*`, category writes |
| Media | `gallery:manage` | `/api/gallery*` |
| Reviews | `reviews:moderate` | `/api/admin/reviews` |
| Homepage | `homepage:manage` | `/api/admin/homepage*` |
| Roles | `roles:manage` | `/api/admin/roles` |
| Feature Flags | `featureFlags:manage` | `/api/admin/feature-flags*` |
| Settings | `settings:manage` (or admin) | `/api/admin/settings` |
| Audit | `audit:read` | `/api/admin/audit-logs` |

## Sensitive release controls

- publish/schedule/approve tour releases:
  - `POST /api/admin/tours/[id]/release`
- process due scheduled releases:
  - `POST /api/admin/process-catalog-releases`
- batch approval:
  - `POST /api/admin/catalog/releases/batch-approve`
- rollback-to-draft apply:
  - `POST /api/admin/catalog/versions/[versionId]/apply`

## Next hardening target

- Move from role-enum + matrix to a first-class permission table when approval workflows require finer-grained policy.


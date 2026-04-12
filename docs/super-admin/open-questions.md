# Super Admin Open Questions

1. Should super-admin roles remain mapped to the existing Prisma `Role` enum for now, or do we want a first-class permission table in the next backend phase?
2. `CatalogEntityVersion` now exists as the initial release/history foundation. Do tours and options still need fully separate draft/live records as the next step, or should version snapshots remain the long-term source of draft truth?
3. What is the expected approval model for publish:
   - single approver
   - two-step approval
   - role-based approval by domain
4. Should scheduled releases be processed in the storefront app, or by a separate worker/job host later?
5. Do channel mapping fields belong directly on `Tour` and `TourOption`, or in separate integration tables?
6. Should the long-term media model stay URL-first, or should it move toward object-key / asset-id references only?
7. Is there an intended operator-admin app split planned soon, or should storefront `/admin` remain the operational surface for the next few phases?
8. Which environment should become the default super-admin preview target:
   - current local storefront
   - staging storefront
   - same-environment storefront only

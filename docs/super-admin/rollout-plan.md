# Super Admin Rollout Plan

## Sprint 1

- finish repo audit and architecture docs
- harden super-admin route map and shell
- align shared routes, statuses, and validation helpers
- ship improved overview, tours workspace, tour studio foundation, options foundation

## Sprint 2

- add dedicated preview route
- add more complete bulk actions and quick tour actions
- expand media library route with shared gallery/upload flows
- ship data-backed governance routes and legacy admin escape hatches

## Sprint 3

- move homepage control fully under `/merchandising/homepage`
- connect audit page to real audit API data
- add roles and feature flags governance views
- add first release diff and compare surface

## Sprint 4

- add catalog draft/live/versioning schema and APIs
- add release records and scheduled publish model
- split public tour detail from admin write routes

Status:
- initial catalog versioning is implemented with `CatalogEntityVersion`
- super-admin and storefront admin clients now write through `/api/admin/tours`
- tour release actions now persist version records for submit/approve/schedule/publish
- true draft/live entity separation is implemented for tours and options
- scheduled release execution is available through admin and cron endpoints
- governance routes (roles, flags, settings, taxonomy, media, pricing, availability) are data-backed in super-admin

## Migration path

1. Use super-admin for strategic catalog work first.
2. Keep `/admin` in storefront for operator workflows.
3. Keep legacy tour editor as fallback until parity is good enough.
4. Once true draft/live separation exists, deprecate strategic editing from legacy `/admin`.

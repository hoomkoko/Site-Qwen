# Super Admin Route Map

## Primary route groups

```txt
/overview
/catalog
/catalog/tours
/catalog/tours/[tourId]
/catalog/tours/[tourId]/preview
/catalog/options
/catalog/options/[optionId]
/catalog/categories
/catalog/destinations
/catalog/locations
/content-media/library
/content-media/reviews
/merchandising/homepage
/merchandising/collections
/pricing-inventory/pricing-rules
/pricing-inventory/availability
/governance/releases
/governance/audit
/governance/roles
/governance/feature-flags
/settings
```

## Compatibility routes to keep during migration

- `/`
  - overview landing inside `super-admin`
- `/releases`
  - compatibility alias to governance releases
- `/audit`
  - compatibility alias to governance audit
- `/merchandising`
  - compatibility alias to merchandising homepage

## Legacy storefront admin redirects (strategic editing retired)

- `/admin/tours` -> `super-admin /catalog/tours`
- `/admin/tours/new` and `/admin/add-tour` -> `super-admin /catalog/tours/new`
- `/admin/tours/[id]` -> `super-admin /catalog/tours/[id]`
- `/admin/tours/[id]/options*` -> `super-admin /catalog/options*`
- `/admin/homepage` -> `super-admin /merchandising/homepage`
- `/admin/gallery` -> `super-admin /content-media/library`

## Route intentions

- `/overview`
  - release posture, catalog health, QA alerts, approval focus
- `/catalog/tours`
  - master tour catalog workspace with list/table controls
- `/catalog/tours/[tourId]`
  - guided Tour Editor Studio
- `/catalog/tours/[tourId]/preview`
  - release-safe preview surface across card/PDP/cart/checkout states
- `/catalog/options`
  - options workspace by tour and release health
- `/catalog/options/[optionId]`
  - dedicated Option Editor Studio
- `/catalog/categories`
  - taxonomy governance and category completeness
- `/catalog/destinations`
  - discovery destination ordering and destination metadata
- `/catalog/locations`
  - meeting, map, timezone, and pickup-location governance
- `/content-media/library`
  - shared media library and upload queue
- `/content-media/reviews`
  - review and social-proof curation
- `/merchandising/homepage`
  - homepage control center with draft/live/publish state
- `/merchandising/collections`
  - curated collections and badge logic
- `/pricing-inventory/pricing-rules`
  - pricing logic and future margin-safe override tools
- `/pricing-inventory/availability`
  - availability and slot-state control
- `/governance/releases`
  - release lane, blockers, publish decisions, rollback posture
- `/governance/audit`
  - cross-entity audit history and filtered activity feed
- `/governance/roles`
  - super-admin role and permissions visibility
- `/governance/feature-flags`
  - strategic flag governance
- `/settings`
  - environment, integration, and platform settings

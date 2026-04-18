# Super Admin Route Map

## Primary route groups

```txt
/dashboard
/tours
/tours/new
/tours/[tourId]
/tours/[tourId]/preview
/homepage
/media
/taxonomy
/taxonomy/categories
/taxonomy/destinations
/bookings
/reporting
/users-access
/reviews
/settings
```

## Compatibility routes to keep during migration

- `/`
  - redirect to `/dashboard`
- `/overview`
  - compatibility alias to `/dashboard`
- `/catalog`
  - compatibility alias to `/tours`
- `/catalog/tours*`
  - compatibility alias to `/tours*`
- `/catalog/options*`
  - compatibility alias to Tour Studio option drawer deep links
- `/catalog/categories`
  - compatibility alias to `/taxonomy/categories`
- `/catalog/destinations`
  - compatibility alias to `/taxonomy/destinations`
- `/catalog/locations`
  - compatibility alias to `/taxonomy/destinations`
- `/content-media/library`
  - compatibility alias to `/media`
- `/content-media/reviews`
  - compatibility alias to `/reviews`
- `/releases`
  - compatibility alias to tours unpublished view
- `/audit`
  - compatibility alias to `/users-access`
- `/merchandising`
  - compatibility alias to `/homepage`
- `/merchandising/homepage`
  - compatibility alias to `/homepage`
- `/merchandising/collections`
  - compatibility alias to `/homepage`
- `/pricing-inventory/pricing-rules`
  - compatibility alias to `/tours`
- `/pricing-inventory/availability`
  - compatibility alias to `/tours`
- `/governance/releases`
  - compatibility alias to tours unpublished view
- `/governance/audit`
  - compatibility alias to `/users-access`
- `/governance/roles`
  - compatibility alias to `/users-access`
- `/governance/feature-flags`
  - compatibility alias to `/settings`

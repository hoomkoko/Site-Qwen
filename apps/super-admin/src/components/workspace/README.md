# Workspace Legacy Layer

`components/workspace/` is now a compatibility layer.

ADR-07 adopts this ownership model:

- `components/ui/`: reusable primitives
- `components/forms/`: reusable form controls
- `components/data/`: reusable data/filter/query widgets
- `components/feature/<surface>/`: surface-owned feature components
- `components/shell/`: app chrome and route infrastructure

Existing workspace files remain here until their owning surface or primitive migration is complete.
New imports should prefer the categorized entry points when an equivalent exists.

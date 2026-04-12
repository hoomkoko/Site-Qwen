# Super Admin Domain Model

## Core entities

### Tour

- Identity:
  - id
  - internal title
  - public title
  - slug
  - reference code
- Taxonomy:
  - category
  - destination
  - location
  - tags
- Content:
  - subtitle
  - description
  - highlights
  - inclusions
  - exclusions
  - important info
  - FAQs/policies
- Media:
  - hero image
  - gallery
  - video
- Booking:
  - pricing summary
  - guide info
  - meeting info
  - booking questions
  - add-ons
- Release:
  - lifecycle state
  - readiness score
  - warnings
  - blockers
  - audit trail

### Tour Option

- Identity:
  - id
  - parent tour id
  - internal label
  - public title
  - sort order
- Merchandising:
  - default flag
  - popular flag
  - premium/private flags
  - summary bullets
- Sellability:
  - pricing type
  - prices
  - discount/original price
  - time slots
  - languages
  - capacity rules
  - meeting override
- Release:
  - readiness score
  - warnings
  - blockers

### Media Asset

- Identity:
  - id
  - url
  - mime type
  - dimensions
  - file size
- Metadata:
  - alt text
  - category/tags
  - author/upload source
- Governance:
  - usage references
  - hero suitability
  - archive/delete state

### Homepage Draft / Version

- Draft snapshot:
  - hero
  - featured tours
  - featured reviews
  - destination ordering
  - preview mode
- Version:
  - version number
  - status
  - change summary
  - published at
  - created by
  - rolled back from

### Audit Event

- actor
- entity type
- entity id
- action
- metadata
- timestamp
- source surface
- optional diff payload

## Recommended next entities

### Catalog Entity Version

- entity type
- entity id
- parent entity type
- parent entity id
- version number
- serialized snapshot
- diff summary
- change note
- created by
- created at
- status
- published at
- scheduled for
- rolled back from version

Implemented now for `Tour` and `TourOption` via Prisma `CatalogEntityVersion`.

### Catalog Release

- id
- entity references
- owner
- note
- scheduled for
- published at
- rollback source

### Catalog QA Issue

- entity type
- entity id
- severity
- field/section
- message
- blocking boolean

### Channel Mapping

- entity type
- entity id
- supplier code
- GYG id
- Viator id
- Klook id
- notes
- sync flags

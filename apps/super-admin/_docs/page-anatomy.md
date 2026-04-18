# Page Anatomy

## List / queue surfaces

Use this for Dashboard support panels, Tours, Media, Bookings, Reviews, Reporting tables, and Users.

1. `PageHeader`
2. filters / saved views / density controls
3. table or queue body
4. bulk actions or inspector affordance
5. pagination or completion state

## Editor surfaces

Use this for Tour Studio, Homepage, and Settings.

1. `EditorHeader`
2. section or tab navigation
3. focused editing panel
4. contextual rail for readiness, history, or operational notes
5. save / publish controls near the active editing context

## Settings-specific rule

- Each tab saves independently.
- Read-only environment-backed values stay visible and explicit.
- Feature flags are the only destructive workflow inside Settings and must confirm before delete.

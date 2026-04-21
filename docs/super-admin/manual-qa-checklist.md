# Super Admin Manual QA Checklist

## Core Shell

- [ ] Login succeeds for each supported fixed role.
- [ ] Sidebar navigation exposes only allowed surfaces for the active role.
- [ ] Root route redirects to `/dashboard`.
- [ ] Legacy compatibility links redirect into canonical routes.

## Dashboard

- [ ] KPI strip loads without layout breakage.
- [ ] Revenue, bookings, cancellation, and funnel charts render together.
- [ ] Pending task ordering matches booking issues -> reviews -> media -> homepage -> tours.
- [ ] Dashboard links open the correct downstream workspace.

## Tours

- [ ] Tours list loads with saved views, filters, sorting, and inline edits.
- [ ] Row click opens the correct Tour Studio record.
- [ ] Inline status, visibility, and badge edits persist after refresh.
- [ ] Create new tour opens the shell-first draft form.

## Tour Studio And Preview

- [ ] Shell creation redirects straight into required first-option authoring.
- [ ] Saving the first option returns to the product editor with the new option visible.
- [ ] Basics, media, experience content, itinerary, logistics, pricing, and options all save.
- [ ] Option drawer supports create, edit, duplicate, and set default.
- [ ] Preview opens PDP, cart, and checkout surfaces.
- [ ] Preview refresh reflects the latest saved draft.
- [ ] Tour publish remains available when warnings exist.

## Homepage

- [ ] Hero settings save and reflect in draft preview.
- [ ] Block add, duplicate, reorder, hide, and remove all persist.
- [ ] Featured tours, category highlights, destination highlights, testimonial rail, FAQ, stats/trust, and collage editors save structured data correctly.
- [ ] Homepage publish succeeds and updates live state.
- [ ] Homepage rollback restores the selected version.

## Media

- [ ] Upload multiple assets into the shared library.
- [ ] Upload failures remain local and do not break the page.
- [ ] Inspector edits update alt text, category, and review posture.
- [ ] Duplicate watch and reorder workflows behave correctly.
- [ ] Embedded media pickers in Tour Studio and Homepage round-trip values correctly.

## Taxonomy

- [ ] Categories support create, edit, hide/show, ordering, image assignment, and delete safety.
- [ ] Destinations support create, edit, hide/show, ordering, image assignment, and delete safety.
- [ ] Category and destination edits appear in dependent selectors.

## Bookings

- [ ] Bookings filters, search, and queue metrics stay coherent.
- [ ] Booking drawer opens from the table.
- [ ] Confirm, cancel, resend confirmation, and flag actions update the record.
- [ ] Issue-focused filters remain aligned with booking detail content.

## Reporting

- [ ] Date range and compare controls update the KPI strip and charts together.
- [ ] Funnel ordering remains Homepage visit -> Tour page view -> Add to cart -> Checkout -> Paid booking.
- [ ] Export matches the active filters.

## Users And Access

- [ ] Invite staff user flow creates the account and reports invite/fallback state clearly.
- [ ] Create staff user flow returns a temporary password.
- [ ] Role changes persist and audit history updates.
- [ ] Suspend/reactivate works without breaking the table state.

## Reviews

- [ ] Saved views open the intended moderation slice.
- [ ] Approve, reject, hide, feature, and reply all persist.
- [ ] Review drawer media inspection works on records with photos.

## Settings

- [ ] Settings page contains only global/system-wide configuration.
- [ ] Feature flags and recent settings history render without runtime errors.

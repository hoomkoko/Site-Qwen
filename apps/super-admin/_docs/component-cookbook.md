# Component Cookbook

## Shell

- `SuperAdminShell`: wraps every protected route with sidebar, header, and main content.
- `SuperAdminTelemetryProvider`: captures page-view, route performance, and action events.
- `DevAxeAudit`: development-only runtime audit for WCAG regressions.

## Settings

- `SettingsWorkspace`: root container for the Phase 4 settings surface.
- `SettingsSectionForm`: group-scoped settings editor for `workspace`, `branding`, `integrations`, and `notifications`.
- `FeatureFlagsPanel`: flag registry plus create/edit/toggle/delete controls.
- `SettingsHistoryRail`: right rail for recent history, scope guidance, and environment posture.

## Primitives already in use

- `Tabs`: section navigation for editor-like surfaces.
- `Badge`: compact status and count indicator.
- `AlertDialog`: destructive confirmation with optional type-to-confirm.
- `FormSubmitButton`: pending-aware submit control for server-action forms.

## When to add a new component

- Add one when the pattern repeats across at least two surfaces.
- Keep visual primitives generic and move domain logic into feature components.
- If a component needs route data, prefer a thin server wrapper and a focused client leaf.

## Documentation expectation

- Shared components should be mentioned here when introduced.
- Include the owning workflow and where the component is expected to be reused.

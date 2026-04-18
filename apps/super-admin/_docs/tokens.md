# Tokens

The super-admin currently relies on CSS custom properties in `src/app/globals.css`.

## Core surfaces

- `--app-bg`
- `--surface-sidebar`
- `--surface-content`
- `--surface-editor`
- `--surface-raised`
- `--surface-modal`

## Borders and text

- `--color-border-subtle`
- `--color-border-default`
- `--color-border-strong`
- `--text-primary`
- `--text-secondary`
- `--text-muted`
- `--text-subtle`

## Status

- `--accent`
- `--success`
- `--warning`
- `--danger`
- `--info`

## Practical rule

- New shared components should prefer existing semantic tokens over hard-coded colors.
- If a new token is needed, add it once here and in `globals.css` rather than burying it in a component.

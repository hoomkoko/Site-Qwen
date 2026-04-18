# Accessibility Checklist

## Required before merge

- Run keyboard-only through the primary action path.
- Verify visible focus on sidebar, command menu, tabs, forms, and destructive confirms.
- Confirm headings and landmarks stay intact after loading and error states.
- Ensure every form control has a programmatic label.
- Ensure required fields are marked in text (for example `Email (required)`), not by asterisks alone.
- Ensure server-action errors are visible in text, not color alone.
- Ensure form errors are associated with fields via `aria-describedby`.
- Ensure all table headers use `<th scope="col">` and complex tables include a `<caption>`.
- Ensure pagination changes are announced via `aria-live`.
- Run Playwright a11y smoke with axe on primary routes when credentials are available.

## Shell checks

- Skip link lands on `#main-content`.
- Command menu opens with `Ctrl+K` and closes with `Escape`.
- Sidebar links are reachable and announce current page.

## Settings checks

- Tabs are keyboard navigable.
- Env-backed fields are read-only but still readable.
- Delete feature flag flow exposes `alertdialog` semantics and type-to-confirm copy.

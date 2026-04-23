# AGENTS.md

## Scope
This file applies to `super-admin/**`.

## Admin-specific rule
The admin is the operational control plane for the storefront.
Any admin field, workflow, or configuration must have a clear product meaning.

Do not leave behind:
- orphan fields
- purely decorative settings with no product effect
- legacy structures that conflict with storefront behavior
- unclear setup flows for operations users
- GYG-inconsistent structures when the target is GYG parity

## UX standard
The admin should feel:
- calm
- premium
- operational
- structured
- consistent

It should not feel:
- prototype-like
- crowded
- generic
- visually fragmented
- only technically functional

## Must verify for admin tasks
- data entry flow clarity
- empty / loading / error / saved states
- desktop and tablet usability at minimum
- whether the same setup is accurately reflected in storefront behavior
- no new mismatch between admin controls and storefront rendering

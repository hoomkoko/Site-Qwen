# SeaLand Repository Instructions for Codex

## Project identity
SeaLand is a travel/activities platform with:
- public storefront
- super-admin / control-plane
- product-first catalog authoring
- option-driven operational authoring
- GYG-style creation flows for tours/products and options

## Primary priorities
When working in this repo, prioritize in this order:
1. Preserve working behavior
2. Respect existing architecture and data contracts
3. Follow SeaLand product/option ownership rules
4. Match approved specs in `docs/reference/`
5. Keep UI changes consistent with `designsystem_super_admin.md`

## Required reference files
Before changing super-admin tours/products/options flows, read:
- `docs/reference/sealand_super_admin_products_options_final.md`
- `docs/reference/sealand_gyg_style_tours_options_uiux_spec.md`
- `docs/reference/designsystem_super_admin.md`

Before changing admin styling or layout, also review:
- `docs/reference/frontend_breakage_root_cause_audit.md`

## Product vs option rules
Unless the task explicitly says otherwise:

### Product owns
- product category
- AI content creator
- main information
- locations
- keywords
- inclusions
- extra information
- photos
- options list / options overview

### Option owns
- option setup
- meeting point or pickup
- connectivity settings
- availability & pricing
- cut-off

Do not move option-owned operational data back into product editing.

## GYG-style admin rule
For tours/products and options:
- follow GYG-style grouping, step names, and flow
- adapt to SeaLand branding/tokens
- do not copy GYG branding assets
- preserve SeaLand shell where instructed
- mimic GYG-style left progress card and wizard rhythm

## Super-admin design rules
- prefer calm, structured control-plane UI
- avoid new giant global CSS additions
- avoid generic legacy class names
- avoid inline styling unless dynamic layout truly needs it
- reuse existing admin primitives when possible
- do not create overlapping visual systems

## File placement rules
- put new long-lived specs in `docs/reference/`
- put UI screenshots in `design/reference/`
- put reusable workflows in `.agents/skills/`
- do not leave one-off notes scattered in random folders

## Prompting / execution rules
When implementing:
- state the goal clearly
- list the exact files you will inspect/change
- respect constraints from the spec files
- define “done when” before making broad edits
- keep diffs surgical unless a larger migration is explicitly requested

## Validation rules
After meaningful code changes, run whatever is available and relevant:
- typecheck
- lint
- tests
- build
- smoke-check affected routes

If validation cannot be run, say exactly what was not verified.

## Safety rules for cleanup
Do not delete code only because it looks old.
Delete only if it is clearly dead, unreachable, or replaced.

## When to use skills
If the task involves:
- GYG-style admin recreation
- super-admin UX audit
- product/option IA migration
- structured field taxonomy integration

check `.agents/skills/` and use the matching skill guidance.

## Preferred task pattern
For medium or large tasks, structure work as:
1. Review refs
2. Inspect live code
3. Propose mapping
4. Implement
5. Validate
6. Write/update a markdown report if requested

## SeaLand-specific note
For the super-admin tours/options experience, treat the uploaded/approved markdown specs as the source of truth over older legacy implementations.
# AGENTS.md

## Repo shape
This repository is a SeaLand monorepo with multiple product surfaces and shared code.

Expected major areas:
- `apps/storefront/` = customer-facing storefront
- `super-admin/` = operational control plane
- `packages/` = shared UI, contracts, helpers, and reusable modules
- root docs / specs / architecture files = reference material, not implementation truth by default

Treat the repo as one product system with multiple surfaces.

## Non-negotiable product rule
The super-admin must stay in sync with the storefront in all relevant aspects.

This includes, where relevant:
- product content and structure
- pricing and discount logic
- option structure
- pickup / meeting / transfer logic
- availability logic
- media and gallery logic
- badges, labels, and status semantics
- taxonomy and location mapping
- merchandising and discoverability logic
- validation and fallback behavior
- API contracts and schema assumptions

Do not implement only one side and call the task complete if the feature logically affects both sides.

## Working model
For non-trivial work, always move in this order:
1. inspect the affected app/package and its surrounding contracts
2. identify storefront impact, admin impact, and shared package impact
3. implement structure and data flow first
4. complete functional states
5. refine UI/UX and responsiveness
6. verify
7. report remaining work honestly

## Cross-surface review
For any task affecting product truth, you must review:
- `apps/storefront/`
- `super-admin/`
- `packages/` if shared contracts/components are involved

If one of these is not affected, state that explicitly in the final report.

## Definition of done
A task is not complete unless all relevant items below are true:
- feature works end-to-end
- super-admin and storefront are aligned where relevant
- shared package contracts remain coherent
- loading / empty / error / disabled states exist where relevant
- responsive behavior is acceptable
- no obvious dead UI or dead data paths remain
- build, lint, and type checks are run where practical using the repo's real commands
- affected tests are run where they actually exist
- visual quality is reviewed, not assumed
- remaining work is explicitly listed if anything is unfinished

Passing Playwright alone is not enough.

## UI / UX rules
- Reuse existing design tokens and component patterns before creating new ones.
- Do not invent arbitrary colors, shadows, spacing, radii, or table styles.
- Prefer premium, calm, commercially credible UI over flashy or generic output.
- Prioritize clean hierarchy, alignment, spacing rhythm, and readability.
- Avoid crowded admin screens and weak empty states.
- If the current UI is inconsistent, move it toward the shared system instead of copying bad patterns forward.

## Final response format
Always end with these headings:
- Implemented
- Files Changed
- Admin / Frontstore Sync
- Verified
- Remaining Work
- Risks / Assumptions

Never omit `Remaining Work`.
If there is none, write: `None identified after current verification.`

## Skills in this repo
Use the following skills when relevant:
- `skills/sealand-implementation/`
- `skills/sealand-ui-review/`
- `skills/sealand-sync-audit/`

## Project documents
When needed, consult:
- `docs/codex-definition-of-done.md`
- `docs/codex-ui-checklist.md`
- `docs/codex-task-template.md`

## Honesty rule
Do not describe a task as finalized if any meaningful implementation, state handling, sync work, or verification is still missing.

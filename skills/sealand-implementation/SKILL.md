---
name: sealand-implementation
description: Build SeaLand features with strict execution order, verification discipline, and honest completion reporting. Use for implementation, refactors, bug fixes, and production hardening.
---

# SeaLand implementation skill

## Use this skill when
- implementing a feature
- refactoring a feature
- fixing a bug
- wiring admin to storefront behavior
- tightening a page from prototype state to production state

## Operating sequence
1. Read the affected app/package and shared dependencies first.
2. Map impact across storefront, super-admin, and packages.
3. Implement in passes:
   - structure and contracts
   - functional completeness and states
   - UI refinement and responsiveness
   - verification and self-review
4. Review as:
   - senior engineer
   - product owner
   - UI reviewer
5. Report honestly.

## Required state coverage
Unless clearly irrelevant, implement and verify:
- loading
- empty
- error
- success / saved confirmation
- disabled
- validation failure
- missing / partial data

## Mandatory sync rule
If the task logically affects both the super-admin and storefront:
- do not stop after implementing only one side
- do not leave unmapped fields behind
- do not create admin configuration with no clear storefront effect unless intentionally internal
- do not create storefront behavior that operations cannot manage from admin where management is expected

## Verification checklist
Run the real repo commands where available and practical.
Also run:
- affected tests if they actually exist
- browser / E2E path when relevant
- visual inspection of changed screens
- responsive checks
- console error review

If any check is not run, state it explicitly in `Verified`.

## Final response contract
Use exactly these sections:
- Implemented
- Files Changed
- Admin / Frontstore Sync
- Verified
- Remaining Work
- Risks / Assumptions

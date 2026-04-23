# Recommended placement for the real SeaLand monorepo

Use this layout:

```text
repo-root/
├─ AGENTS.md
├─ skills/
│  ├─ sealand-implementation/SKILL.md
│  ├─ sealand-ui-review/SKILL.md
│  └─ sealand-sync-audit/SKILL.md
├─ docs/
│  ├─ codex-definition-of-done.md
│  ├─ codex-ui-checklist.md
│  └─ codex-task-template.md
├─ apps/
│  └─ storefront/
│     └─ AGENTS.md
├─ super-admin/
│  └─ AGENTS.md
└─ packages/
   └─ AGENTS.md
```

## Why this layout
- Root `AGENTS.md` gives Codex repo-wide rules.
- `apps/storefront/AGENTS.md` tightens storefront behavior.
- `super-admin/AGENTS.md` tightens admin behavior.
- `packages/AGENTS.md` protects shared contracts and reusable systems.
- `skills/` keeps reusable workflows out of root instructions.
- `docs/` keeps the deeper checklists and templates.

## Optional future additions
Add more local `AGENTS.md` files later only if needed, such as:
- `apps/storefront/src/AGENTS.md`
- `super-admin/src/AGENTS.md`
- package-specific `AGENTS.md` files inside critical shared packages

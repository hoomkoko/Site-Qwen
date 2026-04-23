---
name: sealand-sync-audit
description: Audit and enforce alignment between SeaLand super-admin and storefront. Use when a task affects shared product truth such as pricing, options, availability, media, pickup logic, content, badges, or merchandising.
---

# SeaLand sync audit skill

## Use this skill when
- a feature affects both admin and storefront behavior
- fields were added, removed, or renamed
- option logic changed
- pricing or discount logic changed
- availability or booking logic changed
- media handling changed
- pickup / meeting / transfer logic changed
- labels, badges, or merchandising changed

## Audit questions
For every affected feature, answer:
1. Where is the source of truth?
2. Are storage, API, admin, storefront, and shared package shapes aligned?
3. Can operations fully manage what storefront needs?
4. Does storefront accurately reflect admin configuration?
5. Are fallback and migration risks handled?

## Required output
Add a final section named `Admin / Frontstore Sync` covering:
- admin changes
- storefront changes
- package / contract changes
- remaining mismatches
- migration risks if any

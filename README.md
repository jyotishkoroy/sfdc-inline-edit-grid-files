# Inline Edit Grid (LWC) — Validation + Optimistic UI + Partial Save

A datatable-style **inline edit grid** for a custom object with:
- **Client-side validation** (field + row level)
- **Optimistic UI updates** (fast feedback, revert only failed rows)
- **Partial save** support (`allOrNone=false`) with **row-level error surfacing**
- **Toast summary** (X saved, Y failed) + per-row highlights

This repo is designed to look like a real, shippable module:
- SFDX project structure
- Apex controller + tests
- LWC component
- Jest tests for the LWC logic
- CI workflow (Node-only: lint + jest)

> You can upload these files to GitHub without connecting any Salesforce org.

---

## What you’re demoing (recruiter-friendly)
**Scenario:** edit 10–50 records quickly in a grid, save, and only fix the ones that failed.
- Validation happens before save (no unnecessary server calls)
- Save is partial: successful rows commit, failed rows remain editable and show why they failed

---

## UX behavior notes
- Save disabled until there are changes
- Invalid cells show row errors and block save
- On save: grid updates immediately (optimistic), then only failed rows revert
- Toast summary:
  - Success: `Saved 8 rows`
  - Mixed: `Saved 8 rows, 2 failed — review highlighted rows`

---

## Repo structure
- `force-app/` Salesforce metadata (SFDX source format)
- `docs/` architecture + ADRs
- `.github/workflows/` CI pipeline (lint + jest)

---

## Quick links
- LWC: `force-app/main/default/lwc/inlineEditGrid`
- Apex: `force-app/main/default/classes/GridItemController.cls`
- Object: `force-app/main/default/objects/Grid_Item__c`

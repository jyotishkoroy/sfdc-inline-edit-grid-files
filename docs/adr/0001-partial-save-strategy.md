# ADR 0001: Partial save strategy

## Context
In grid editing, some rows can fail due to validation rules, picklist restrictions, or required fields.
Blocking the entire save creates poor UX and forces users to retry everything.

## Decision
Use `Database.update(records, allOrNone=false)` and return row-level outcomes.
In the UI, keep failed rows in draft state and highlight them with specific messages.

## Consequences
- Users can fix only failed rows
- The code must reconcile server outcomes with optimistic UI updates (revert failed rows)
- Tests must cover mixed success/failure

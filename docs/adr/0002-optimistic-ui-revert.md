# ADR 0002: Optimistic UI with revert-on-failure

## Context
Users expect inline editing grids to feel instant.
Waiting for the server before showing updates makes the component feel laggy.

## Decision
Apply draft values to the local dataset immediately (optimistic).
After server response, revert only the failed records back to their pre-save values.

## Consequences
- Requires a per-record snapshot before save
- Requires careful handling of partial results
- Improves perceived performance and usability

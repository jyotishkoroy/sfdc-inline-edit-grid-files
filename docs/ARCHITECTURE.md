# Architecture

## Components
- **GridItemController (Apex)**
  - `fetch()` returns rows for the grid (cacheable)
  - `save()` updates rows using `Database.update(records, false)` to enable partial saves
  - Returns row-level outcomes for error rendering

- **inlineEditGrid (LWC)**
  - Uses `lightning-datatable` with draft values
  - Runs client-side validation before calling server
  - Applies optimistic UI updates, then reverts failed rows only
  - Surfaces per-row errors using `datatableErrors`

## Error model
Apex returns outcomes:
- `id`
- `success`
- `message`
- `fieldNames` (optional)

LWC maps this into `datatableErrors.rows[id] = { title, messages, fieldNames }`

## Design constraints
- Keep the component dependency-light (no custom datatable type required)
- Demonstrate real-world behavior: partial save + per-row error feedback

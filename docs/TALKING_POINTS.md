# Claims Workbench — Talking Points (Slide Deck)

Concise, presentation-ready slides for the case-study discussion. One idea per
slide; speaker notes in *italics*.

---

## Slide 1 — The problem

- ABC Insurance rebuilds a legacy, document-heavy claims system on a modern UI stack.
- Two hard UI problems: **20,000+ row grid** and **100 MB–1 GB documents**.
- Must be fast, scalable, role-aware, and reliable through long operations.

*Insurance = data + documents. The UI is where adjudication speed is won or lost.*

---

## Slide 2 — Architecture at a glance

- SPA: **React + Redux Toolkit (JS) + Parcel**.
- Three store slices: `auth`, `records`, `documents`.
- All I/O in **abortable async thunks**; UI is memoized presentational components.
- Backend = source of truth (authZ, validation, sort/filter, doc operations).

*Thin, fast client; smart, authoritative backend.*

---

## Slide 3 — Rendering 20k rows

- **Virtualization** (`react-window`): only ~20 visible rows mounted.
- Memory + DOM cost **flat** as data grows.
- **Server-side** sort/filter/search; **debounced** input; **abortable** queries.
- `React.memo` rows + per-row `pendingRowIds` → single-row updates, no full re-render.

*"Render what you can see, fetch what you need, cancel what you don't."*

---

## Slide 4 — Pagination vs infinite scroll vs virtualization

| | Pagination | Infinite scroll | **Virtualization ✅** |
|---|---|---|---|
| Memory | Low | Grows | **Flat** |
| Jump-to-row | Easy | Hard | **Easy** |
| Full sort over set | Per page | Awkward | **Whole set** |
| Best for | Simple lists | Feeds | **Large data grids** |

*We chose virtualization; pagination remains a fallback for constrained devices.*

---

## Slide 5 — RBAC: where enforcement lives

- **Backend = source of truth** — re-checks every read and mutation; filters rows.
- **Frontend = UX only** — show / hide / disable via a declarative permission map.
- Row-level scoping (e.g., region) mirrored client + server.
- 4 roles in the demo: Admin · Adjuster · Reviewer · Read-only.

*Never trust the client. The client just makes the right action obvious.*

---

## Slide 6 — Row → document transition

- Click row → load **manifest only** (page count, size) — instant workspace.
- Never load the whole file; **pages stream on demand** as you scroll.
- Clear loading/progress states keep perceived performance high.

*Opening a 1 GB packet should feel as fast as opening a 1-page memo.*

---

## Slide 7 — Handling 100 MB–1 GB documents

- **Windowed page viewer** — only visible (+overscan) pages mounted.
- **Chunked streaming** (10-page chunks); cached + in-flight ranges deduped.
- Production: **HTTP range requests + CDN**, decode in a **Web Worker**.
- Split/merge run as **server-side async jobs**, not in the browser.

*The browser orchestrates; the backend does the heavy lifting on object storage.*

---

## Slide 8 — Document operations & reliability

- Operations: **edit · split · merge · delete page · comments · annotations**.
- Long ops show **progress + safe cancel/retry** (abortable promise).
- **Atomic**: structural state changes apply only on success — no partial state.
- Annotations/comments keyed by page → **remapped** on add/remove.

*Cancel mid-merge = nothing changes. Consistency is non-negotiable.*

---

## Slide 9 — Optimistic vs pessimistic updates

- **Optimistic** for low-risk edits (assign, status) → snappy UX, rollback on error.
- **Pessimistic** for destructive ops (delete, split, merge) → confirm on server first.
- Idempotency tokens (prod) prevent double-apply on retry.

*Match the update strategy to the blast radius.*

---

## Slide 10 — Performance & scalability summary

- Grid: flat memory via virtualization; server-side ops scale record volume.
- Docs: streaming + workers scale document size; async jobs scale operations.
- Concurrency: stateless client, cacheable reads, queue-backed writes.
- Caching: sparse page cache + query cache; evict to bound memory.

*Scales on all three axes: records, document size, concurrent users.*

---

## Slide 11 — Key trade-offs (one look)

- Virtualization > pagination/infinite scroll for large grids.
- Server-side processing > client for sort/filter/auth and 1 GB ops.
- Pessimistic for destructive, optimistic for cheap edits.
- Cache aggressively, evict deliberately.

---

## Slide 12 — Demo script

1. Switch **Role** → watch Edit/Delete/Assign + doc ops enable/disable.
2. Sort/filter/search the **20k grid** (smooth, flat memory).
3. Click a row → large document opens via **manifest**; scroll to **stream pages**.
4. **Split / Merge**, then **Cancel** mid-progress → no partial state.
5. **Annotate** a page + add a **page comment**.

*Live in `npm start` → http://localhost:1234.*

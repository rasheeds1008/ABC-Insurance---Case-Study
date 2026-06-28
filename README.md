# ABC Insurance — Claims Workbench (Case Study)

A runnable prototype + design package for a scalable, high-performance claims
workbench: a **virtualized 20,000+ row data grid**, **role-based access control**,
and a **large-document workspace** (100 MB–1 GB) with view / edit / split / merge /
delete / page comments / annotations.

**Stack:** React 18 · Redux Toolkit · JavaScript · Parcel · react-window · mocked APIs.

## Quick start

```bash
npm install
npm start        # http://localhost:1234
npm run build    # production bundle → dist/
```

## What to try

1. **Role** selector (top-right): Admin / Adjuster / Reviewer / Read-only — watch
   grid actions and document operations enable/disable (RBAC = UX; backend = truth).
2. Sort, filter, and search the **20,000-claim grid** — only visible rows render.
3. Click a row → a **large document** opens from a manifest; scroll to **stream pages**.
4. Run **Split / Merge / Delete page**, then **Cancel** mid-progress (no partial state).
5. Toggle **Annotate** and add **page-level comments**.

## Deliverables in this repo

| File | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Full design: architecture, state, data flow, performance, reliability, trade-offs, Mermaid diagrams |
| [docs/TALKING_POINTS.md](docs/TALKING_POINTS.md) | Slide-style talking points for the discussion |
| `src/` | Working React + Redux prototype (mocked data/APIs) |

## Project structure

```
src/
  index.html / index.js          App bootstrap
  store/                          Redux store + slices (auth, records, documents)
  api/                           Mock API + 20k-record generator (simulates backend)
  components/
    App.js                       Shell + grid↔workspace switch
    Auth/RoleSwitcher.js         Demo role/region switch
    Grid/                        Virtualized 20k data grid + toolbar + row actions
    Document/                    Large-document workspace (viewer, ops, comments, annotations)
  hooks/                         usePermissions, useDebouncedValue, useElementSize
  utils/                         rbac.js (permission map), format.js
  styles/global.css
```

## Design highlights

- **Grid:** virtualization (flat memory/DOM), server-side sort/filter/search,
  debounced + abortable queries, memoized rows, per-row pending state.
- **Documents:** metadata-first manifest, windowed page rendering, chunked on-demand
  streaming (dedup of cached/in-flight ranges), server-side async split/merge,
  atomic structural updates, page-keyed annotations/comments.
- **RBAC:** declarative permission map for UX; backend remains source of truth;
  row-level (region) scoping mirrored client/server.
- **UX:** loading/skeleton/progress states, safe cancel/retry, optimistic for cheap
  edits and pessimistic for destructive operations.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full rationale and diagrams.

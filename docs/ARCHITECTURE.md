# ABC Insurance — Claims Workbench

## Architecture & Design Document

> Scalable, high-performance web application for managing large claim datasets
> (20,000+ records) and interacting with extremely large documents (100 MB–1 GB),
> with role-based access and advanced data/document operations.

Stack: **React 18 + Redux Toolkit + JavaScript + Parcel** (prototype with mocked APIs).

---

## 1. Goals & constraints recap

| Requirement | Target |
|---|---|
| Grid | 20,000+ rows, sort / filter / row actions (Edit/Delete/Assign) |
| RBAC | records + UI actions filtered by permission; backend = source of truth |
| Row → document | open 100 MB–1 GB document packets smoothly |
| Document workspace | view, edit, split, merge, delete, page comments, annotations |
| Performance | minimal re-renders, flat memory for grid + large docs |
| Scalability | grow records, document size, concurrent users |
| UX | clear loading/progress, perceived performance, safe cancel/retry |
| Reliability | consistent state after split/merge/comment; partial-failure tolerant |

---

## 2. High-level architecture

```mermaid
flowchart LR
  subgraph Client["Browser SPA (React + Redux)"]
    UI["UI Components<br/>Grid · Workspace · Toolbars"]
    Store["Redux Store<br/>auth · records · documents"]
    Thunks["Async Thunks<br/>(abortable)"]
    Worker["Web Worker(s)<br/>PDF decode / chunk ops"]
    UI <--> Store
    Store <--> Thunks
    UI -. heavy CPU .-> Worker
  end

  subgraph Edge["Edge / API Gateway"]
    GW["API Gateway<br/>authN + authZ + rate limit"]
  end

  subgraph Services["Backend services"]
    RecAPI["Records Service<br/>query/sort/filter/paginate"]
    DocAPI["Document Service<br/>range streaming + ops"]
    AuthZ["AuthZ / Policy Service<br/>(source of truth)"]
  end

  subgraph Data["Storage"]
    DB[("Claims DB<br/>indexed + read replicas")]
    Blob[("Object store<br/>S3/Blob + CDN")]
    Q["Op queue / workers<br/>split·merge async"]
  end

  Thunks -->|HTTPS/JSON| GW
  Worker -->|HTTP range| GW
  GW --> RecAPI
  GW --> DocAPI
  GW --> AuthZ
  RecAPI --> DB
  DocAPI --> Blob
  DocAPI --> Q
  Q --> Blob
```

**Component boundaries**

- **UI components** are presentational + container split. Containers read from the
  store via selectors; presentational rows/pages are `React.memo`-ized and receive
  only the slice of data they render.
- **Redux store** holds three slices: `auth` (session + role), `records` (grid),
  `documents` (workspace). Cross-slice coordination happens in thunks, not in
  components.
- **Async thunks** own all I/O. Every thunk is **abortable** (`AbortSignal`) so a
  superseded query or a cancelled operation cleans up automatically.
- **Web workers** (production) handle CPU-heavy work — PDF page decode, chunked
  split/merge hashing — so the main thread stays responsive. The prototype mocks
  this behind the API layer.

---

## 3. State management model

```mermaid
flowchart TD
  A[auth slice] -->|role, region| P[usePermissions hook]
  R[records slice] -->|rows, query, pending| G[DataGrid]
  D[documents slice] -->|manifest, pages, annotations, comments, operation| W[DocumentWorkspace]
  P --> G
  P --> W
```

| Slice | Owns | Notable design choices |
|---|---|---|
| `auth` | userId, name, **role**, region | Drives RBAC; in prod hydrated from JWT/session |
| `records` | rows, total, query (search/filters/sort), selectedId, **pendingRowIds** | Per-row pending map → a row spinner never re-renders the whole grid |
| `documents` | manifest, **sparse `pages` cache**, `loadingRanges`, annotations, comments, operation | Never stores document bytes; pages keyed by number |

**Why Redux here:** shared, long-lived, cross-view state (selection drives the
grid→workspace transition; role drives both views). Redux Toolkit gives us
abortable thunks, memoized selectors, and Immer-based reducers with little
boilerplate. Local/ephemeral UI state (annotate mode, draft comment text) stays
in component `useState` — not everything belongs in the store.

---

## 4. Data flow

### 4.1 Grid query (server-authoritative sort/filter)

```mermaid
sequenceDiagram
  participant U as User
  participant T as Toolbar
  participant S as records slice
  participant API as Records API
  U->>T: type search / change filter / click sort
  T->>S: setSearch / setFilter / setSort
  Note over S: search debounced 300ms
  S->>API: loadClaims(query)  (abortable)
  API-->>S: { rows, total }
  Note over S: previous in-flight request aborted if superseded
  S-->>U: virtualized grid renders ~20 visible rows
```

### 4.2 Row → document workspace

```mermaid
sequenceDiagram
  participant U as User
  participant G as DataGrid
  participant DS as documents slice
  participant API as Document API
  U->>G: click row
  G->>DS: selectRow(id) + openDocument(claim#)
  DS->>API: fetchDocumentManifest()
  API-->>DS: { pageCount, sizeBytes }  (metadata only)
  Note over DS: workspace shows page list immediately
  U->>DS: scroll
  DS->>API: fetchDocumentPages(start,count) per visible chunk
  API-->>DS: page descriptors → merged into sparse cache
```

### 4.3 Long-running operation (split/merge) with cancel

```mermaid
sequenceDiagram
  participant U as User
  participant OT as OperationsToolbar
  participant DS as documents slice
  participant API as Document API
  U->>OT: Split @ page N
  OT->>DS: runOperation(split)  (returns abortable promise)
  loop progress
    API-->>DS: onProgress(%) → setOperationProgress
  end
  alt completes
    API-->>DS: done → manifest.pageCount updated atomically
  else user cancels
    U->>OT: Cancel
    OT->>DS: promise.abort()
    DS-->>U: status = cancelled, NO partial state committed
  end
```

---

## 5. Performance strategy

### 5.1 The 20k+ grid

- **Virtualization (`react-window`)** — only ~20 rows + overscan are mounted.
  DOM nodes and render cost stay **flat** regardless of dataset size. This is the
  core choice over pagination/infinite scroll (see trade-offs).
- **Server-side sort/filter/search** — the API does the heavy ordering; the
  client virtualizes the result. Keeps client memory and CPU bounded as volume
  grows past what's reasonable to ship to the browser.
- **Debounced search (300 ms)** + **abortable queries** — typing doesn't spam the
  backend, and superseded requests are cancelled.
- **`React.memo` rows + `itemData`** — a single row mutation (e.g. assign) updates
  only that row; the `pendingRowIds` map avoids whole-grid re-renders.
- **Stable selectors** (`createSelector`) — derived data is memoized.

### 5.2 The 100 MB–1 GB document

- **Metadata-first** — open with a *manifest* (page count, size). The bytes are
  never loaded wholesale.
- **Windowed page rendering + on-demand streaming** — `onItemsRendered` requests
  only the visible page range (aligned to 10-page chunks). Pages already cached or
  in-flight are skipped → no duplicate fetches, no unbounded memory.
- **HTTP range requests / chunking (production)** — pages stream via byte-range
  requests from object storage behind a CDN; decode happens in a **Web Worker**.
- **Chunked, server-side operations** — split/merge run as async backend jobs
  (queue + workers) that operate on object storage, not in the browser. The client
  tracks progress and applies the structural result to the manifest.
- **Sparse cache eviction (production)** — far-offscreen pages can be dropped from
  the `pages` cache to cap memory; re-fetched on return.

---

## 6. Reliability & consistency

- **Atomic structural updates** — split/merge/delete-page only mutate the manifest
  and remap annotations/comments **after** the operation reports success. A cancel
  or failure commits **nothing** (no partial document state).
- **Page-keyed annotations & comments** — stored by page number and remapped when
  pages are added/removed, so feedback stays attached to the right content.
- **Partial-failure handling** — page fetches fail independently and retry without
  affecting the rest of the document; the grid surfaces a retry on query failure.
- **Idempotent operations (production)** — operation requests carry a client token
  so retries don't double-apply.

---

## 7. Where critical enforcement lives

```mermaid
flowchart LR
  subgraph FE["Frontend (UX only)"]
    direction TB
    fe1["RBAC map → show/hide/disable"]
    fe2["Client validation (fast feedback)"]
  end
  subgraph BE["Backend (source of truth)"]
    direction TB
    be1["AuthZ on every read + mutation"]
    be2["Row-level + field-level scoping"]
    be3["Schema + business validation"]
  end
  fe1 -.guides.-> be1
  fe2 -.guides.-> be3
```

- **Authorization**: backend re-checks **every** request. The frontend RBAC map
  (`utils/rbac.js`) only drives show/hide/disable for UX and must never be the only
  gate. Records are also filtered server-side so unauthorized rows never reach the
  client.
- **Validation**: client validates for fast feedback; server is authoritative.
- **Row-level scoping**: example in the prototype — reviewers/read-only users can
  only act on rows in their region (`canActOnRow`), mirroring server policy.

---

## 8. Key trade-offs

| Decision | Options | Choice & why |
|---|---|---|
| Render 20k rows | Pagination · Infinite scroll · **Virtualization** | **Virtualization** — flat memory/DOM, full sort/filter over the set, no "page hopping". Pagination is simpler/SEO-friendly but fragments large analytical scans; infinite scroll struggles with jump-to and total-count UX. |
| Sort/filter | Client · **Server** | **Server** for source-of-truth ordering, authorization, and scale beyond browser memory; client virtualizes the returned set. |
| Large-doc loading | Full load · **Streaming/partial** | **Streaming** range requests + windowed render — only way to stay responsive at 1 GB. |
| Doc operations | Client-side · **Server-side async** | **Server-side** jobs on object storage; browser can't hold/mutate 1 GB safely. Client shows progress + cancel. |
| Updates | **Optimistic** · Pessimistic | **Pessimistic for destructive** (delete, split/merge) to guarantee consistency; optimistic-friendly for low-risk edits (assign/status) with rollback on failure. |
| Caching | None · **Sparse page cache + query cache** | Cache pages/queries to make revisits instant; evict far-offscreen pages to bound memory. |
| State lib | Context · **Redux Toolkit** | Shared cross-view state + abortable thunks + memoized selectors; ephemeral UI stays local. |

---

## 9. Running the prototype

```bash
npm install
npm start        # http://localhost:1234
npm run build    # production bundle in dist/
```

Try: switch **Role** (top-right) to watch row actions and document operations
enable/disable; sort/filter the 20k grid; click a row to stream a large document;
scroll to see pages stream in; run **Split/Merge** and **Cancel** mid-progress;
toggle **Annotate** and add **page comments**.

---

## 10. Production hardening (beyond the prototype)

- Real auth (OIDC/JWT), backend policy service, audit logging.
- `pdf.js` (or a server render service) in a Web Worker for true page rasterization.
- HTTP range streaming + CDN for document bytes; resumable uploads.
- Operation queue (e.g. SQS/Service Bus) + workers; idempotency tokens.
- Query cache with RTK Query; virtualization windowing tuned per device.
- Observability: Core Web Vitals, long-task tracing, error budgets.
- Accessibility pass (ARIA grid semantics, keyboard nav, focus management).

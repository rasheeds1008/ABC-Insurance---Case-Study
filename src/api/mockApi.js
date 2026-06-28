// -----------------------------------------------------------------------------
// Mock API layer.
//
// This module SIMULATES a backend. Every function returns a Promise and adds
// latency so the UI must handle loading / progress / cancel / retry states the
// same way it would against a real service.
//
// Two ideas are demonstrated here intentionally:
//   1. Records: a "server-side" query endpoint (sort/filter/search/paginate)
//      so the grid can demonstrate the server-driven trade-off. The prototype
//      also keeps the full set client-side to demonstrate virtualization.
//   2. Documents: chunked / streamed page loading for 100 MB - 1 GB files,
//      where the client never holds the whole document in memory at once.
// -----------------------------------------------------------------------------

import { generateClaims } from './mockData';

const LATENCY = { min: 120, max: 360 };
const rand = (min, max) => Math.floor(Math.random() * (max - min) + min);
const delay = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    if (signal) {
      signal.addEventListener('abort', () => {
        clearTimeout(t);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    }
  });

// The "database" lives in module scope to emulate a persistent backend.
let CLAIMS = null;
function db() {
  if (!CLAIMS) CLAIMS = generateClaims(20000);
  return CLAIMS;
}

// ---- Records query -----------------------------------------------------------

function applyQuery(rows, { search, filters, sort }) {
  let out = rows;

  if (search) {
    const q = search.toLowerCase();
    out = out.filter(
      (r) =>
        r.claimNumber.toLowerCase().includes(q) ||
        r.claimant.toLowerCase().includes(q) ||
        r.policyNumber.toLowerCase().includes(q)
    );
  }

  if (filters) {
    out = out.filter((r) =>
      Object.entries(filters).every(([k, v]) => !v || v === 'All' || r[k] === v)
    );
  }

  if (sort && sort.key) {
    const dir = sort.dir === 'desc' ? -1 : 1;
    out = [...out].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return 0;
    });
  }
  return out;
}

/**
 * Fetch the full result set for a query. Returns the rows plus the total count.
 * In a real system this would be paginated; we return the full filtered set so
 * the client can virtualize. The API still does the heavy sort/filter work,
 * mirroring "server is the source of truth" for ordering and authorization.
 */
export async function fetchClaims(query = {}, signal) {
  await delay(rand(LATENCY.min, LATENCY.max), signal);
  const all = db();
  const filtered = applyQuery(all, query);
  // `total` is the grand total (unfiltered) so the UI can show "N of 20,000".
  // `filtered` is how many matched the current query.
  return {
    rows: filtered,
    total: all.length,
    filtered: filtered.length,
    generatedAt: Date.now(),
  };
}

export async function updateClaim(id, patch, signal) {
  await delay(rand(LATENCY.min, LATENCY.max), signal);
  const row = db().find((r) => r.id === id);
  if (!row) throw new Error(`Claim ${id} not found`);
  Object.assign(row, patch);
  return { ...row };
}

export async function deleteClaim(id, signal) {
  await delay(rand(LATENCY.min, LATENCY.max), signal);
  CLAIMS = db().filter((r) => r.id !== id);
  return { id };
}

export async function assignClaim(id, assignee, signal) {
  return updateClaim(id, { assignedTo: assignee }, signal);
}

// ---- Documents (large-file streaming simulation) -----------------------------

const PAGE_LATENCY = { min: 60, max: 180 };

/**
 * Return document metadata only - never the bytes. The client uses this to
 * render a virtualized page list and request pages on demand.
 */
export async function fetchDocumentManifest(documentId, signal) {
  await delay(rand(LATENCY.min, LATENCY.max), signal);
  // Derive a deterministic large-document shape from the id.
  const seed = Number(String(documentId).replace(/\D/g, '')) || 7;
  const pageCount = 320 + (seed % 7) * 110; // ~320 - 980 pages
  const sizeBytes = pageCount * 1.65 * 1024 * 1024; // ~ up to ~1 GB
  return {
    documentId,
    name: `claim-packet-${documentId}.pdf`,
    pageCount,
    sizeBytes: Math.round(sizeBytes),
    mime: 'application/pdf',
  };
}

/**
 * Stream a range of pages. Each page is a lightweight placeholder descriptor,
 * NOT the rendered image - the real renderer would stream bytes via HTTP range
 * requests and decode in a Web Worker. The artificial per-page latency lets the
 * UI demonstrate progressive loading and cancellation.
 */
export async function fetchDocumentPages(documentId, startPage, count, signal) {
  await delay(rand(PAGE_LATENCY.min, PAGE_LATENCY.max), signal);
  const pages = [];
  for (let i = 0; i < count; i++) {
    const pageNumber = startPage + i;
    pages.push({
      pageNumber,
      width: 850,
      height: 1100,
      // A small synthetic text snippet stands in for decoded content.
      preview: `Page ${pageNumber} — adjudication notes, policy clauses and supporting evidence.`,
    });
  }
  return { documentId, startPage, pages };
}

// Long-running document operations (split / merge) report progress so the UI
// can show progress + a safe cancel.
export async function runDocumentOperation(kind, payload, onProgress, signal) {
  const steps = 8;
  for (let s = 1; s <= steps; s++) {
    await delay(rand(90, 220), signal);
    if (onProgress) onProgress(Math.round((s / steps) * 100));
  }
  return { kind, payload, completedAt: Date.now() };
}

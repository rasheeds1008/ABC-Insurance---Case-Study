import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as api from '../../api/mockApi';

// -----------------------------------------------------------------------------
// Documents slice: owns the large-document workspace.
//
// Key idea: we NEVER hold the whole 100 MB - 1 GB document in memory. We keep:
//   - manifest (metadata only)
//   - a sparse cache of loaded pages keyed by page number
//   - annotations + comments keyed by page number
//   - an operations log (split / merge / delete page) with progress + status
// -----------------------------------------------------------------------------

export const openDocument = createAsyncThunk(
  'documents/openDocument',
  async ({ documentId }, { signal }) => {
    const manifest = await api.fetchDocumentManifest(documentId, signal);
    return manifest;
  }
);

export const loadPageRange = createAsyncThunk(
  'documents/loadPageRange',
  async ({ documentId, startPage, count }, { signal }) => {
    const result = await api.fetchDocumentPages(documentId, startPage, count, signal);
    return result;
  }
);

export const runOperation = createAsyncThunk(
  'documents/runOperation',
  async ({ kind, payload }, { dispatch, signal }) => {
    const result = await api.runDocumentOperation(
      kind,
      payload,
      (progress) => dispatch(setOperationProgress(progress)),
      signal
    );
    return result;
  }
);

const initialState = {
  manifest: null,
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  pages: {}, // pageNumber -> page descriptor
  loadingRanges: {}, // "start:count" -> true (prevents duplicate fetches)
  annotations: {}, // pageNumber -> [{ id, x, y, w, h, color }]
  comments: {}, // pageNumber -> [{ id, author, text, at }]
  operation: null, // { kind, status, progress, payload }
};

const documentsSlice = createSlice({
  name: 'documents',
  initialState,
  reducers: {
    closeDocument() {
      return initialState;
    },
    addAnnotation(state, action) {
      const { pageNumber, annotation } = action.payload;
      if (!state.annotations[pageNumber]) state.annotations[pageNumber] = [];
      state.annotations[pageNumber].push(annotation);
    },
    removeAnnotation(state, action) {
      const { pageNumber, id } = action.payload;
      state.annotations[pageNumber] = (state.annotations[pageNumber] || []).filter(
        (a) => a.id !== id
      );
    },
    addComment(state, action) {
      const { pageNumber, comment } = action.payload;
      if (!state.comments[pageNumber]) state.comments[pageNumber] = [];
      state.comments[pageNumber].push(comment);
    },
    setOperationProgress(state, action) {
      if (state.operation) state.operation.progress = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(openDocument.pending, (state) => {
        state.status = 'loading';
        state.error = null;
        state.pages = {};
        state.loadingRanges = {};
      })
      .addCase(openDocument.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.manifest = action.payload;
      })
      .addCase(openDocument.rejected, (state, action) => {
        if (action.error.name === 'AbortError') return;
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(loadPageRange.pending, (state, action) => {
        const { startPage, count } = action.meta.arg;
        state.loadingRanges[`${startPage}:${count}`] = true;
      })
      .addCase(loadPageRange.fulfilled, (state, action) => {
        const { startPage } = action.meta.arg;
        const { count } = action.meta.arg;
        delete state.loadingRanges[`${startPage}:${count}`];
        for (const page of action.payload.pages) {
          state.pages[page.pageNumber] = page;
        }
      })
      .addCase(loadPageRange.rejected, (state, action) => {
        const { startPage, count } = action.meta.arg;
        delete state.loadingRanges[`${startPage}:${count}`];
      })
      .addCase(runOperation.pending, (state, action) => {
        state.operation = {
          kind: action.meta.arg.kind,
          payload: action.meta.arg.payload,
          status: 'running',
          progress: 0,
        };
      })
      .addCase(runOperation.fulfilled, (state, action) => {
        if (state.operation) {
          state.operation.status = 'done';
          state.operation.progress = 100;
        }
        // Apply structural effect of the operation to the manifest so the page
        // list reflects the new document state (reliability: consistent state).
        const op = action.payload;
        if (op.kind === 'deletePage' && state.manifest) {
          const removed = op.payload.pageNumber;
          state.manifest.pageCount -= 1;
          const next = {};
          for (const [num, page] of Object.entries(state.pages)) {
            const n = Number(num);
            if (n === removed) continue;
            const newNum = n > removed ? n - 1 : n;
            next[newNum] = { ...page, pageNumber: newNum };
          }
          state.pages = next;
        }
        if (op.kind === 'split' && state.manifest) {
          state.manifest.pageCount = op.payload.atPage;
        }
        if (op.kind === 'merge' && state.manifest) {
          state.manifest.pageCount += op.payload.addedPages || 0;
        }
      })
      .addCase(runOperation.rejected, (state, action) => {
        if (state.operation) {
          state.operation.status =
            action.error.name === 'AbortError' ? 'cancelled' : 'failed';
        }
      });
  },
});

export const {
  closeDocument,
  addAnnotation,
  removeAnnotation,
  addComment,
  setOperationProgress,
} = documentsSlice.actions;

export const selectDocumentsState = (s) => s.documents;

export default documentsSlice.reducer;

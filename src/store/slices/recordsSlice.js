import { createSlice, createAsyncThunk, createSelector } from '@reduxjs/toolkit';
import * as api from '../../api/mockApi';

// -----------------------------------------------------------------------------
// Records slice: owns the 20k+ claim grid state.
// The query (search/filters/sort) is sent to the mock API so ordering and
// filtering happen "server-side". The returned set is virtualized on the client.
// -----------------------------------------------------------------------------

export const loadClaims = createAsyncThunk(
  'records/loadClaims',
  async (query, { signal }) => {
    const result = await api.fetchClaims(query, signal);
    return result;
  }
);

export const editClaim = createAsyncThunk(
  'records/editClaim',
  async ({ id, patch }) => {
    const updated = await api.updateClaim(id, patch);
    return updated;
  }
);

export const removeClaim = createAsyncThunk(
  'records/removeClaim',
  async ({ id }) => {
    await api.deleteClaim(id);
    return { id };
  }
);

export const assignClaim = createAsyncThunk(
  'records/assignClaim',
  async ({ id, assignee }) => {
    const updated = await api.assignClaim(id, assignee);
    return updated;
  }
);

const initialState = {
  rows: [],
  total: 0,
  status: 'idle', // idle | loading | succeeded | failed
  error: null,
  query: {
    search: '',
    filters: { status: 'All', type: 'All', priority: 'All' },
    sort: { key: 'dateFiled', dir: 'desc' },
  },
  selectedId: null,
  // Tracks per-row pending mutations so individual rows can show a spinner
  // without re-rendering the whole grid.
  pendingRowIds: {},
};

const recordsSlice = createSlice({
  name: 'records',
  initialState,
  reducers: {
    setSearch(state, action) {
      state.query.search = action.payload;
    },
    setFilter(state, action) {
      const { key, value } = action.payload;
      state.query.filters[key] = value;
    },
    setSort(state, action) {
      const key = action.payload;
      const current = state.query.sort;
      state.query.sort =
        current.key === key
          ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
          : { key, dir: 'asc' };
    },
    selectRow(state, action) {
      state.selectedId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadClaims.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadClaims.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.rows = action.payload.rows;
        state.total = action.payload.total;
      })
      .addCase(loadClaims.rejected, (state, action) => {
        if (action.error.name === 'AbortError') return; // superseded query
        state.status = 'failed';
        state.error = action.error.message;
      })
      // Optimistic-friendly row mutations
      .addCase(editClaim.pending, (state, action) => {
        state.pendingRowIds[action.meta.arg.id] = true;
      })
      .addCase(editClaim.fulfilled, (state, action) => {
        delete state.pendingRowIds[action.payload.id];
        const idx = state.rows.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.rows[idx] = action.payload;
      })
      .addCase(assignClaim.pending, (state, action) => {
        state.pendingRowIds[action.meta.arg.id] = true;
      })
      .addCase(assignClaim.fulfilled, (state, action) => {
        delete state.pendingRowIds[action.payload.id];
        const idx = state.rows.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.rows[idx] = action.payload;
      })
      .addCase(removeClaim.pending, (state, action) => {
        state.pendingRowIds[action.meta.arg.id] = true;
      })
      .addCase(removeClaim.fulfilled, (state, action) => {
        delete state.pendingRowIds[action.payload.id];
        state.rows = state.rows.filter((r) => r.id !== action.payload.id);
        state.total -= 1;
        if (state.selectedId === action.payload.id) state.selectedId = null;
      });
  },
});

export const { setSearch, setFilter, setSort, selectRow } = recordsSlice.actions;

// Selectors
export const selectRecordsState = (s) => s.records;
export const selectRows = (s) => s.records.rows;
export const selectQuery = (s) => s.records.query;
export const selectSelectedRow = createSelector(
  [selectRows, (s) => s.records.selectedId],
  (rows, id) => rows.find((r) => r.id === id) || null
);

export default recordsSlice.reducer;

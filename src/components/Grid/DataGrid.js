import React, { useEffect, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FixedSizeList as List } from 'react-window';
import {
  loadClaims,
  setSort,
  selectRow,
  selectQuery,
} from '../../store/slices/recordsSlice';
import { openDocument } from '../../store/slices/documentsSlice';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useElementSize } from '../../hooks/useElementSize';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/rbac';
import { COLUMNS } from './columns';
import GridToolbar from './GridToolbar';
import RowActions from './RowActions';

const ROW_HEIGHT = 44;

// -----------------------------------------------------------------------------
// Virtualized data grid for 20k+ rows.
//
// Why virtualization (vs pagination / infinite scroll): only the ~20 visible
// rows are mounted in the DOM at any time, so memory + render cost stay flat as
// the dataset grows. Sorting/filtering/search are pushed to the (mock) backend.
// -----------------------------------------------------------------------------

export default function DataGrid() {
  const dispatch = useDispatch();
  const query = useSelector(selectQuery);
  const rows = useSelector((s) => s.records.rows);
  const total = useSelector((s) => s.records.total);
  const status = useSelector((s) => s.records.status);
  const error = useSelector((s) => s.records.error);
  const selectedId = useSelector((s) => s.records.selectedId);
  const pendingRowIds = useSelector((s) => s.records.pendingRowIds);

  const perms = usePermissions();
  const canViewDoc = perms.can(PERMISSIONS.VIEW_DOCUMENT);

  // Debounce search so we don't re-query on every keystroke.
  const debouncedSearch = useDebouncedValue(query.search, 300);

  // Re-query whenever the (debounced) query changes. The thunk is abortable, so
  // superseded requests are cancelled automatically by Redux Toolkit.
  useEffect(() => {
    const promise = dispatch(
      loadClaims({ ...query, search: debouncedSearch })
    );
    return () => promise.abort();
  }, [dispatch, debouncedSearch, query.filters, query.sort]);

  const onRowClick = useCallback(
    (row) => {
      dispatch(selectRow(row.id));
      if (canViewDoc) {
        dispatch(openDocument({ documentId: row.claimNumber }));
      }
    },
    [dispatch, canViewDoc]
  );

  const [containerRef, size] = useElementSize();

  const itemData = useMemo(
    () => ({ rows, selectedId, pendingRowIds, onRowClick }),
    [rows, selectedId, pendingRowIds, onRowClick]
  );

  return (
    <section className="grid-panel">
      <GridToolbar total={total} visible={rows.length} status={status} />

      <div className="grid">
        <GridHeader query={query} onSort={(k) => dispatch(setSort(k))} />

        <div className="grid__body" ref={containerRef}>
          {status === 'failed' && (
            <div className="grid__error">
              <p>Failed to load claims: {error}</p>
              <button className="btn" onClick={() => dispatch(loadClaims(query))}>
                Retry
              </button>
            </div>
          )}

          {status === 'loading' && rows.length === 0 && (
            <GridSkeleton rowHeight={ROW_HEIGHT} />
          )}

          {rows.length > 0 && size.height > 0 && (
            <List
              height={size.height}
              width={size.width}
              itemCount={rows.length}
              itemSize={ROW_HEIGHT}
              itemData={itemData}
              overscanCount={6}
            >
              {Row}
            </List>
          )}

          {status === 'succeeded' && rows.length === 0 && (
            <div className="grid__empty">No claims match the current filters.</div>
          )}
        </div>
      </div>
    </section>
  );
}

function GridHeader({ query, onSort }) {
  return (
    <div className="grid__header" role="row">
      {COLUMNS.map((col) => {
        const active = query.sort.key === col.key;
        return (
          <div
            key={col.key}
            className={`grid__hcell ${col.align === 'right' ? 'is-right' : ''} ${
              col.sortable ? 'is-sortable' : ''
            }`}
            style={{ flex: `0 0 ${col.width}px` }}
            onClick={col.sortable ? () => onSort(col.key) : undefined}
            role="columnheader"
          >
            {col.label}
            {active && <span className="sort-caret">{query.sort.dir === 'asc' ? ' ▲' : ' ▼'}</span>}
          </div>
        );
      })}
      <div className="grid__hcell grid__hcell--actions">Actions</div>
    </div>
  );
}

// Memoized row: react-window passes index + style; data comes via itemData.
// React.memo prevents re-render unless this row's slice of data changes.
const Row = React.memo(function Row({ index, style, data }) {
  const { rows, selectedId, pendingRowIds, onRowClick } = data;
  const row = rows[index];
  const isSelected = row.id === selectedId;

  return (
    <div
      className={`grid__row ${isSelected ? 'is-selected' : ''}`}
      style={style}
      onClick={() => onRowClick(row)}
      role="row"
    >
      {COLUMNS.map((col) => (
        <div
          key={col.key}
          className={`grid__cell ${col.align === 'right' ? 'is-right' : ''}`}
          style={{ flex: `0 0 ${col.width}px` }}
          role="cell"
        >
          {col.render ? col.render(row) : row[col.key]}
        </div>
      ))}
      <div className="grid__cell grid__cell--actions">
        <RowActions row={row} pending={!!pendingRowIds[row.id]} />
      </div>
    </div>
  );
});

function GridSkeleton({ rowHeight }) {
  return (
    <div className="grid__skeleton">
      {Array.from({ length: 14 }).map((_, i) => (
        <div key={i} className="grid__skeleton-row" style={{ height: rowHeight }} />
      ))}
    </div>
  );
}

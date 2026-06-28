import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setSearch, setFilter, selectQuery } from '../../store/slices/recordsSlice';

const STATUS_OPTIONS = ['All', 'New', 'In Review', 'Pending Docs', 'Approved', 'Denied', 'Escalated'];
const TYPE_OPTIONS = ['All', 'Auto', 'Home', 'Health', 'Life', 'Travel', 'Liability'];
const PRIORITY_OPTIONS = ['All', 'Low', 'Medium', 'High', 'Critical'];

// Toolbar dispatches query changes. The grid reloads via the mock API (server-
// side sort/filter/search) - the toolbar itself stays dumb and controlled.
export default function GridToolbar({ total, visible, status }) {
  const dispatch = useDispatch();
  const query = useSelector(selectQuery);

  return (
    <div className="toolbar">
      <input
        className="toolbar__search"
        type="search"
        placeholder="Search claim #, claimant, policy…"
        value={query.search}
        onChange={(e) => dispatch(setSearch(e.target.value))}
      />

      <Select
        label="Status"
        value={query.filters.status}
        options={STATUS_OPTIONS}
        onChange={(v) => dispatch(setFilter({ key: 'status', value: v }))}
      />
      <Select
        label="Type"
        value={query.filters.type}
        options={TYPE_OPTIONS}
        onChange={(v) => dispatch(setFilter({ key: 'type', value: v }))}
      />
      <Select
        label="Priority"
        value={query.filters.priority}
        options={PRIORITY_OPTIONS}
        onChange={(v) => dispatch(setFilter({ key: 'priority', value: v }))}
      />

      <div className="toolbar__spacer" />
      <div className="toolbar__count">
        {status === 'loading' ? (
          <span className="muted">Loading…</span>
        ) : (
          <span>
            <strong>{visible.toLocaleString()}</strong> of{' '}
            <strong>{total.toLocaleString()}</strong> claims
          </span>
        )}
      </div>
    </div>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="toolbar__select">
      <span className="toolbar__select-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

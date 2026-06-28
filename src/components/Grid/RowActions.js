import React from 'react';
import { useDispatch } from 'react-redux';
import { editClaim, removeClaim, assignClaim } from '../../store/slices/recordsSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/rbac';

const ASSIGNEES = ['A. Morgan', 'B. Chen', 'C. Patel', 'D. Garcia', 'E. Novak'];

// Row actions are filtered/disabled by RBAC for UX. The backend re-checks each
// mutation, so disabling here is purely to guide the user (never the only gate).
export default function RowActions({ row, pending }) {
  const dispatch = useDispatch();
  const perms = usePermissions();

  const allowEdit = perms.can(PERMISSIONS.EDIT_RECORD) && perms.canActOnRow(row);
  const allowDelete = perms.can(PERMISSIONS.DELETE_RECORD) && perms.canActOnRow(row);
  const allowAssign = perms.can(PERMISSIONS.ASSIGN_RECORD) && perms.canActOnRow(row);

  const onEdit = (e) => {
    e.stopPropagation();
    const next = prompt('Update status', row.status);
    if (next && next !== row.status) {
      dispatch(editClaim({ id: row.id, patch: { status: next } }));
    }
  };

  const onAssign = (e) => {
    e.stopPropagation();
    const assignee = ASSIGNEES[Math.floor(Math.random() * ASSIGNEES.length)];
    dispatch(assignClaim({ id: row.id, assignee }));
  };

  const onDelete = (e) => {
    e.stopPropagation();
    if (confirm(`Delete ${row.claimNumber}? This cannot be undone.`)) {
      dispatch(removeClaim({ id: row.id }));
    }
  };

  if (pending) return <span className="row-actions__pending">Saving…</span>;

  return (
    <div className="row-actions" onClick={(e) => e.stopPropagation()}>
      <button className="btn btn--ghost" disabled={!allowEdit} onClick={onEdit} title="Edit status">
        Edit
      </button>
      <button className="btn btn--ghost" disabled={!allowAssign} onClick={onAssign} title="Assign adjuster">
        Assign
      </button>
      <button
        className="btn btn--ghost btn--danger"
        disabled={!allowDelete}
        onClick={onDelete}
        title="Delete claim"
      >
        Delete
      </button>
    </div>
  );
}

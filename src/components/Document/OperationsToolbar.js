import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { runOperation } from '../../store/slices/documentsSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/rbac';

// Long-running document operations (split / merge / delete page). Each shows
// progress and a safe cancel. The thunk promise is abortable; cancelling rejects
// with AbortError and the slice marks the operation 'cancelled' (no partial
// state is committed - reliability requirement).
export default function OperationsToolbar({ activePage }) {
  const dispatch = useDispatch();
  const operation = useSelector((s) => s.documents.operation);
  const perms = usePermissions();
  const canEdit = perms.can(PERMISSIONS.EDIT_DOCUMENT);
  const canAnnotate = perms.can(PERMISSIONS.ANNOTATE_DOCUMENT);

  const running = operation && operation.status === 'running';
  const promiseRef = React.useRef(null);

  const start = (kind, payload) => {
    const p = dispatch(runOperation({ kind, payload }));
    promiseRef.current = p;
  };

  const cancel = () => {
    if (promiseRef.current) promiseRef.current.abort();
  };

  return (
    <div className="ops">
      <button
        className="btn"
        disabled={!canEdit || running}
        onClick={() => start('split', { atPage: activePage })}
        title="Split document at the active page"
      >
        Split @ {activePage}
      </button>
      <button
        className="btn"
        disabled={!canEdit || running}
        onClick={() => start('merge', { addedPages: 25 })}
        title="Merge another packet into this document"
      >
        Merge
      </button>
      <button
        className="btn btn--danger"
        disabled={!canEdit || running}
        onClick={() => start('deletePage', { pageNumber: activePage })}
        title="Delete the active page"
      >
        Delete page
      </button>

      <span className={`ops__annotate-flag ${canAnnotate ? '' : 'is-off'}`}>
        {canAnnotate ? 'Annotations enabled' : 'Annotations read-only'}
      </span>

      {operation && (
        <div className="ops__progress" role="status">
          <span className="ops__progress-label">
            {operation.kind} · {labelFor(operation.status)}
          </span>
          {running && (
            <>
              <div className="progressbar">
                <div className="progressbar__fill" style={{ width: `${operation.progress}%` }} />
              </div>
              <button className="btn btn--ghost" onClick={cancel}>
                Cancel
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function labelFor(status) {
  switch (status) {
    case 'running':
      return 'in progress';
    case 'done':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    case 'failed':
      return 'failed';
    default:
      return status;
  }
}

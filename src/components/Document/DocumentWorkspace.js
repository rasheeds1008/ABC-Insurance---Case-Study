import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { closeDocument, openDocument } from '../../store/slices/documentsSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/rbac';
import { formatBytes } from '../../utils/format';
import DocumentViewer from './DocumentViewer';
import CommentsPanel from './CommentsPanel';
import OperationsToolbar from './OperationsToolbar';

const ANNOTATE_COLOR = 'rgba(255, 214, 10, 0.35)';

// The document workspace: opened when a grid row is selected. Manages the
// transition from grid -> workspace, the page viewer, operations, and comments.
export default function DocumentWorkspace() {
  const dispatch = useDispatch();
  const manifest = useSelector((s) => s.documents.manifest);
  const status = useSelector((s) => s.documents.status);
  const error = useSelector((s) => s.documents.error);
  const selectedRowId = useSelector((s) => s.records.selectedId);

  const perms = usePermissions();
  const canAnnotate = perms.can(PERMISSIONS.ANNOTATE_DOCUMENT);

  const [activePage, setActivePage] = useState(1);
  const [annotateMode, setAnnotateMode] = useState(false);

  if (!selectedRowId && status === 'idle') {
    return (
      <section className="workspace workspace--empty">
        <div className="workspace__placeholder">
          <h2>Document workspace</h2>
          <p className="muted">
            Select a claim from the grid to open its associated documents
            (100&nbsp;MB – 1&nbsp;GB packets stream on demand).
          </p>
        </div>
      </section>
    );
  }

  if (status === 'loading') {
    return (
      <section className="workspace workspace--empty">
        <div className="workspace__placeholder">
          <div className="spinner" />
          <p>Opening document…</p>
        </div>
      </section>
    );
  }

  if (status === 'failed') {
    return (
      <section className="workspace workspace--empty">
        <div className="workspace__placeholder">
          <p>Could not open document: {error}</p>
          <button
            className="btn"
            onClick={() => dispatch(openDocument({ documentId: manifest?.documentId }))}
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (!manifest) return null;

  return (
    <section className="workspace">
      <header className="workspace__header">
        <div className="workspace__title">
          <button className="btn btn--ghost" onClick={() => dispatch(closeDocument())}>
            ← Back to grid
          </button>
          <div>
            <h2>{manifest.name}</h2>
            <p className="muted">
              {manifest.pageCount.toLocaleString()} pages · {formatBytes(manifest.sizeBytes)} ·
              streamed on demand
            </p>
          </div>
        </div>

        <div className="workspace__tools">
          {perms.can(PERMISSIONS.ANNOTATE_DOCUMENT) && (
            <button
              className={`btn ${annotateMode ? 'btn--primary' : ''}`}
              onClick={() => setAnnotateMode((m) => !m)}
            >
              {annotateMode ? 'Annotating…' : 'Annotate'}
            </button>
          )}
          <OperationsToolbar activePage={activePage} />
        </div>
      </header>

      <div className="workspace__body">
        <DocumentViewer
          documentId={manifest.documentId}
          pageCount={manifest.pageCount}
          activePage={activePage}
          setActivePage={setActivePage}
          annotateEnabled={annotateMode && canAnnotate}
          annotateColor={ANNOTATE_COLOR}
        />
        <CommentsPanel activePage={activePage} />
      </div>
    </section>
  );
}

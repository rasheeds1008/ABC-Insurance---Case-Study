import React from 'react';
import AnnotationLayer from './AnnotationLayer';

// A single document page. When its data hasn't streamed in yet it renders a
// lightweight placeholder, so scrolling never blocks on network.
const DocumentPage = React.memo(function DocumentPage({
  pageNumber,
  page,
  annotations,
  commentCount,
  annotateEnabled,
  annotateColor,
  isActive,
  onActivate,
}) {
  return (
    <div className={`doc-page ${isActive ? 'is-active' : ''}`} onClick={onActivate}>
      <div className="doc-page__chrome">
        <span className="doc-page__num">Page {pageNumber}</span>
        {commentCount > 0 && (
          <span className="doc-page__comment-count">💬 {commentCount}</span>
        )}
      </div>

      <div className="doc-page__canvas">
        {page ? (
          <div className="doc-page__content">{page.preview}</div>
        ) : (
          <div className="doc-page__loading">Streaming page {pageNumber}…</div>
        )}
        <AnnotationLayer
          pageNumber={pageNumber}
          annotations={annotations}
          enabled={annotateEnabled}
          color={annotateColor}
        />
      </div>
    </div>
  );
});

export default DocumentPage;

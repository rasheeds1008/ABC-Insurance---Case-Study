import React, { useCallback, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { FixedSizeList as List } from 'react-window';
import { loadPageRange } from '../../store/slices/documentsSlice';
import { useElementSize } from '../../hooks/useElementSize';
import DocumentPage from './DocumentPage';

const PAGE_ITEM_HEIGHT = 560;
const CHUNK = 10; // pages requested per network round-trip

// -----------------------------------------------------------------------------
// Virtualized page viewer for 100 MB - 1 GB documents.
//
// Only on-screen pages are mounted. As the user scrolls, onItemsRendered asks
// the store to stream the visible (+overscan) page range. Pages already cached
// or already in-flight are skipped, so we never re-fetch and never hold the
// whole document in memory.
// -----------------------------------------------------------------------------
export default function DocumentViewer({
  documentId,
  pageCount,
  activePage,
  setActivePage,
  annotateEnabled,
  annotateColor,
}) {
  const dispatch = useDispatch();
  const pages = useSelector((s) => s.documents.pages);
  const annotations = useSelector((s) => s.documents.annotations);
  const comments = useSelector((s) => s.documents.comments);
  const loadingRanges = useSelector((s) => s.documents.loadingRanges);

  const [containerRef, size] = useElementSize();
  const requested = useRef(new Set());

  const ensureRange = useCallback(
    (start, stop) => {
      // Align to CHUNK boundaries and request any chunk not yet loaded/in-flight.
      const firstChunk = Math.floor(start / CHUNK) * CHUNK;
      const lastChunk = Math.floor(stop / CHUNK) * CHUNK;
      for (let c = firstChunk; c <= lastChunk; c += CHUNK) {
        const startPage = c + 1;
        const count = Math.min(CHUNK, pageCount - c);
        const key = `${startPage}:${count}`;
        if (pages[startPage] || loadingRanges[key] || requested.current.has(key)) {
          continue;
        }
        requested.current.add(key);
        dispatch(loadPageRange({ documentId, startPage, count }));
      }
    },
    [dispatch, documentId, pageCount, pages, loadingRanges]
  );

  const onItemsRendered = useCallback(
    ({ overscanStartIndex, overscanStopIndex, visibleStartIndex }) => {
      ensureRange(overscanStartIndex, overscanStopIndex);
      setActivePage(visibleStartIndex + 1);
    },
    [ensureRange, setActivePage]
  );

  const Item = useCallback(
    ({ index, style }) => {
      const pageNumber = index + 1;
      return (
        <div style={style}>
          <DocumentPage
            pageNumber={pageNumber}
            page={pages[pageNumber]}
            annotations={annotations[pageNumber] || EMPTY}
            commentCount={(comments[pageNumber] || EMPTY).length}
            annotateEnabled={annotateEnabled}
            annotateColor={annotateColor}
            isActive={pageNumber === activePage}
            onActivate={() => setActivePage(pageNumber)}
          />
        </div>
      );
    },
    [pages, annotations, comments, annotateEnabled, annotateColor, activePage, setActivePage]
  );

  return (
    <div className="doc-viewer" ref={containerRef}>
      {size.height > 0 && (
        <List
          height={size.height}
          width={size.width}
          itemCount={pageCount}
          itemSize={PAGE_ITEM_HEIGHT}
          onItemsRendered={onItemsRendered}
          overscanCount={2}
        >
          {Item}
        </List>
      )}
    </div>
  );
}

const EMPTY = [];

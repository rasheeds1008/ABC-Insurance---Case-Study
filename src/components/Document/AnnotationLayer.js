import React, { useState, useRef, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { addAnnotation, removeAnnotation } from '../../store/slices/documentsSlice';

// Annotation overlay. Click-drag draws a highlight rectangle stored per page.
// Coordinates are stored as fractions (0..1) so they survive zoom/resize and
// could be persisted to the backend unchanged.
export default function AnnotationLayer({ pageNumber, annotations, enabled, color }) {
  const dispatch = useDispatch();
  const ref = useRef(null);
  const [draft, setDraft] = useState(null);
  const start = useRef(null);

  const toFraction = useCallback((e) => {
    const rect = ref.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    };
  }, []);

  const onMouseDown = (e) => {
    if (!enabled) return;
    start.current = toFraction(e);
    setDraft({ ...start.current, w: 0, h: 0 });
  };

  const onMouseMove = (e) => {
    if (!enabled || !start.current) return;
    const p = toFraction(e);
    setDraft({
      x: Math.min(p.x, start.current.x),
      y: Math.min(p.y, start.current.y),
      w: Math.abs(p.x - start.current.x),
      h: Math.abs(p.y - start.current.y),
    });
  };

  const onMouseUp = () => {
    if (!enabled || !start.current || !draft) return;
    if (draft.w > 0.01 && draft.h > 0.01) {
      dispatch(
        addAnnotation({
          pageNumber,
          annotation: { id: `a-${Date.now()}`, ...draft, color },
        })
      );
    }
    start.current = null;
    setDraft(null);
  };

  return (
    <div
      ref={ref}
      className={`annotation-layer ${enabled ? 'is-enabled' : ''}`}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {annotations.map((a) => (
        <div
          key={a.id}
          className="annotation"
          style={{
            left: `${a.x * 100}%`,
            top: `${a.y * 100}%`,
            width: `${a.w * 100}%`,
            height: `${a.h * 100}%`,
            background: a.color,
          }}
          title="Click to remove"
          onClick={(e) => {
            e.stopPropagation();
            if (enabled) dispatch(removeAnnotation({ pageNumber, id: a.id }));
          }}
        />
      ))}
      {draft && (
        <div
          className="annotation annotation--draft"
          style={{
            left: `${draft.x * 100}%`,
            top: `${draft.y * 100}%`,
            width: `${draft.w * 100}%`,
            height: `${draft.h * 100}%`,
            background: color,
          }}
        />
      )}
    </div>
  );
}

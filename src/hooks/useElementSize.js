import { useState, useEffect, useRef, useCallback } from 'react';

// ResizeObserver-based size hook so react-window gets explicit pixel dimensions
// without pulling in react-virtualized-auto-sizer.
export function useElementSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onRef = useCallback((node) => {
    ref.current = node;
  }, []);

  useEffect(() => {
    if (!ref.current) return undefined;
    const el = ref.current;
    const ro = new ResizeObserver((entries) => {
      const cr = entries[0].contentRect;
      setSize({ width: cr.width, height: cr.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [onRef, size];
}

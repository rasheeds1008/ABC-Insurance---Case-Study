import { useEffect, useRef, useState } from 'react';

// Debounce a rapidly-changing value (e.g. search input) so we don't fire a
// query on every keystroke. Reduces re-renders and backend load.
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef(null);

  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer.current);
  }, [value, delay]);

  return debounced;
}

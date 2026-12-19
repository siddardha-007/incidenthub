import { useEffect, useState } from 'react';

// Returns `value` only after it has stopped changing for `delay` ms.
export default function useDebounce(value, delay = 400, onDebouncedChange) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
      onDebouncedChange?.(value);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay, onDebouncedChange]);

  return debounced;
}
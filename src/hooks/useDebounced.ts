import { useEffect, useState } from 'react';

/** The value as it was when it last stood still for `ms`. */
export function useDebounced<T>(value: T, ms: number): T {
  const [still, setStill] = useState(value);
  useEffect(() => { const t = setTimeout(() => setStill(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return still;
}

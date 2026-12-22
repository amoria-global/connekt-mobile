import { useCallback, useEffect, useRef, useState } from 'react';
import { searchPhotographers, type Photographer } from './api';

/**
 * The directory for a pick list: the first page at once, and the next ones as the list is scrolled. Nothing is loaded while
 * `enabled` is false.
 */
export function usePhotographerPages(enabled: boolean, search = '') {
  const [items, setItems] = useState<Photographer[]>([]);
  const [loading, setLoading] = useState(enabled);
  const next = useRef(0);
  const more = useRef(true);
  const busy = useRef(false);
  const ticket = useRef(0);

  const load = useCallback(async () => {
    if (!enabled || busy.current || !more.current) return;
    busy.current = true;
    const mine = ticket.current;
    setLoading(true);
    try {
      const page = await searchPhotographers({ search, page: next.current, size: 30 });
      if (mine !== ticket.current) return;
      next.current += 1;
      more.current = next.current < page.totalPages;
      setItems((cur) => [...cur, ...page.items.filter((p) => !cur.some((c) => c.id === p.id))]);
    } catch {
      // what is already listed stays, and scrolling asks again
    } finally {
      if (mine === ticket.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  }, [enabled, search]);

  useEffect(() => {
    ticket.current += 1;
    next.current = 0;
    more.current = true;
    busy.current = false;
    setItems([]);
    void load();
  }, [load]);

  return { items, loading, loadMore: load };
}

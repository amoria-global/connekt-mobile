import { useCallback, useEffect, useState } from 'react';
import { getGiftCatalog, type GiftCatalogItem } from '@/features/streams/api';
import { isApiError } from '@/store/auth';

/** Read once and kept while the app runs, for the tray and the bar together. */
let kept: GiftCatalogItem[] | null = null;
let asking: Promise<GiftCatalogItem[]> | null = null;

/** The gifts that can be sent, cheapest first as the server orders them. */
export function useGiftCatalog(wanted = true) {
  const [gifts, setGifts] = useState(kept), [error, setError] = useState<string | null>(null), [turn, setTurn] = useState(0);
  useEffect(() => {
    if (!wanted || kept) return undefined;
    let here = true;
    asking ??= getGiftCatalog().then((c) => c.gifts).finally(() => { asking = null; });
    asking.then((g) => { if (g.length) kept = g; if (here) { setGifts(g); setError(null); } }).catch((e) => { if (here) setError(isApiError(e) ? e.message : 'Could not load gifts. Check your connection.'); });
    return () => { here = false; };
  }, [wanted, turn]);
  const again = useCallback(() => { setError(null); setTurn((n) => n + 1); }, []);
  const known = gifts ?? kept; // the other one of the two may have read it meanwhile
  return { gifts: known, error, loading: wanted && !known && !error, again };
}

/**
 * The Explore cart: the items a viewer picked, kept in memory for the session and priced by the server at checkout.
 * Adding is idempotent (adding twice is one item). The last add leaves a toast with Undo behind, and a "flight" the
 * floating cart animates, so every place that adds (a tile's +, the item page, Saved, the long-press menu) feels the same.
 */
import { create } from 'zustand';
import type { ExploreItem } from './api';

export type CartToast = { key: number; kind: 'one' | 'many'; id?: string; title?: string; n?: number };
export type Flight = { key: number; uri: string; x: number; y: number };

type State = {
  items: ExploreItem[];
  toast: CartToast | null;
  flight: Flight | null;
  has: (id: string) => boolean;
  /** Adds or removes. A fresh add raises the toast; pass `from` (a tile's window rect) for the flying thumbnail. */
  toggle: (item: ExploreItem, from?: { x: number; y: number }) => void;
  add: (item: ExploreItem, from?: { x: number; y: number }) => void;
  /** Adds every item not already in the cart and returns how many were new. */
  addMany: (items: ExploreItem[]) => number;
  remove: (id: string) => void;
  clear: () => void;
  dismissToast: () => void;
};

let seq = 0;

export const useCart = create<State>((set, get) => ({
  items: [],
  toast: null,
  flight: null,
  has: id => get().items.some(i => i.id === id),
  add: (item, from) => {
    if (get().items.some(i => i.id === item.id)) return;
    const key = ++seq;
    set(s => ({
      items: [...s.items, item],
      toast: { key, kind: 'one', id: item.id, title: item.title },
      flight: from && item.thumbnailUrl ? { key, uri: item.thumbnailUrl, x: from.x, y: from.y } : null,
    }));
  },
  toggle: (item, from) => {
    if (get().items.some(i => i.id === item.id)) set(s => ({ items: s.items.filter(i => i.id !== item.id), toast: null }));
    else get().add(item, from);
  },
  addMany: list => {
    const fresh = list.filter(i => !get().items.some(c => c.id === i.id));
    if (fresh.length === 0) return 0;
    set(s => ({ items: [...s.items, ...fresh], toast: { key: ++seq, kind: 'many', n: fresh.length }, flight: null }));
    return fresh.length;
  },
  remove: id => set(s => ({ items: s.items.filter(i => i.id !== id), toast: s.toast?.id === id ? null : s.toast })),
  clear: () => set({ items: [], toast: null, flight: null }),
  dismissToast: () => set({ toast: null }),
}));

/** Items the account already owns, so a tile shows "Owned" instead of "+" and the cart can drop them with a notice. */
type OwnedState = { ids: string[]; setIds: (ids: string[]) => void; merge: (ids: string[]) => void };
export const useOwned = create<OwnedState>(set => ({
  ids: [],
  setIds: ids => set({ ids }),
  merge: ids => set(s => ({ ids: Array.from(new Set([...s.ids, ...ids])) })),
}));

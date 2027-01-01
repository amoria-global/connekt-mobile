/**
 * From a list of photos to the pages of a book, by the same plain rules as the website: always the same for the same photos in the same
 * order, and nobody is left out.
 */
import type { Photobook, PhotobookPhoto } from '@/features/photobooks/api';
import { CLOTHS } from '@/theme/look';

export type Leaf = { kind: 'title' | 'end' } | { kind: 'full' | 'one' | 'pair' | 'trio' | 'four'; photos: PhotobookPhoto[] };
const SIZE = { full: 1, one: 1, pair: 2, trio: 3, four: 4 } as const;
type Plan = keyof typeof SIZE;
const PLANS: Record<'wall' | 'grid' | 'leather' | 'magazine', Plan[]> = { leather: ['one', 'pair', 'trio', 'one', 'four'], magazine: ['full', 'full', 'pair', 'one', 'full', 'trio'], wall: ['full', 'one', 'pair', 'full', 'trio', 'one'], grid: ['full', 'four', 'pair', 'full', 'four', 'trio'] };

export function pagesOf(book: { photos: PhotobookPhoto[]; layout?: string }): Leaf[] {
  const plan = PLANS[book.layout === 'gallery-wall' ? 'wall' : book.layout === 'leather' || book.layout === 'magazine' ? book.layout : 'grid'], photos = book.photos, out: Leaf[] = [{ kind: 'title' }];
  for (let i = 0, at = 0; at < photos.length; i++) {
    const left = photos.length - at, want = plan[i % plan.length], kind = SIZE[want] <= left ? want : (['full', 'pair', 'trio'] as const)[left - 1];
    out.push({ kind, photos: photos.slice(at, at + SIZE[kind]) }); at += SIZE[kind];
  }
  out.push({ kind: 'end' });
  return out;
}

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/** A book keeps its cloth for life. */
export const clothOf = (b: { id: string; name: string }) => { const [cloth, ink] = CLOTHS[hash(b.id + b.name) % CLOTHS.length]; return { cloth, ink }; };

/** How a book stands with somebody: bound, tied up until something is paid, or still loose on the workbench. */
export type Body = 'box' | 'tied' | 'bench';
export const bodyOf = (b: { status?: string }): Body => { const s = (b.status ?? '').toUpperCase(); return s === 'COMPLETED' || s === 'RESUBMITTED' ? 'box' : s === 'PENDING_PAYMENT' ? 'tied' : 'bench'; };
export type { Photobook };

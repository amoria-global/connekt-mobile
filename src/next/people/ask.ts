/** What somebody asks the directory for, and the order of the day. The same rules as the website, so both show the same people. */
import type { PhotographerSearch } from '@/features/photographers/api';

export type Budget = 'all' | 'budget' | 'moderate' | 'premium' | 'luxury';
export type Order = 'turn' | 'newest' | 'most_jobs' | 'top_rated' | 'price_asc' | 'price_desc';
export type Wish = { category: string; city: string; on: string; budget: Budget; rating: '' | '3' | '4' | '4.5'; order: Order };
export const ANYBODY: Wish = { category: '', city: '', on: '', budget: 'all', rating: '', order: 'turn' };
export const BUDGETS = ['all', 'budget', 'moderate', 'premium', 'luxury'] as const, ORDERS = ['turn', 'top_rated', 'most_jobs', 'price_asc', 'price_desc', 'newest'] as const, RATINGS = ['', '3', '4', '4.5'] as const;
export const SIZE = 50, PAGES = 4;

const PRICES: Record<Budget, Pick<PhotographerSearch, 'minPrice' | 'maxPrice' | 'priceCurrency'>> = {
  all: {}, budget: { maxPrice: 50000, priceCurrency: 'RWF' }, moderate: { minPrice: 50000, maxPrice: 150000, priceCurrency: 'RWF' }, premium: { minPrice: 150000, maxPrice: 300000, priceCurrency: 'RWF' }, luxury: { minPrice: 300000, priceCurrency: 'RWF' },
};
const SORTS: Record<Order, PhotographerSearch['sort']> = { turn: undefined, top_rated: 'rating', most_jobs: 'jobs', price_asc: 'price', price_desc: 'price_desc', newest: 'newest' };

export const askOf = (w: Wish, q: string): PhotographerSearch => ({ search: q.trim() || undefined, category: w.category || undefined, location: w.city || undefined, availableOn: w.on || undefined, minRating: w.rating ? Number(w.rating) : undefined, sort: SORTS[w.order], ...PRICES[w.budget] });

/** Everybody gets a turn at the front. The order is mixed by the day and has nothing to do with who pays or who is popular. */
const placeOf = (id: string, day: number): number => { let h = (day * 2654435761) >>> 0; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
export const inTurn = <T extends { id: string }>(list: T[], day: number): T[] => [...list].sort((a, b) => placeOf(a.id, day) - placeOf(b.id, day));

/** The Saturday of this week (today, when it is one) and the one after it. */
export function saturdays(now: Date): [Date, Date] {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((6 - now.getDay() + 7) % 7), 12), b = new Date(a);
  b.setDate(a.getDate() + 7);
  return [a, b];
}

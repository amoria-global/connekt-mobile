/** The rules of a booking, apart from how it looks. */
import { storage } from '@/services/storage';

export type Plan = 'half' | 'seventy' | 'full';
export type Draft = { day: string; packageId: string; studio: boolean; kind: string; title: string; start: string; end: string; place: string; guests: string; notes: string; organizer: string; invites: boolean | null; plan: Plan };
export const EMPTY: Draft = { day: '', packageId: '', studio: false, kind: '', title: '', start: '', end: '', place: '', guests: '', notes: '', organizer: '', invites: null, plan: 'half' };
export const TIMES = ['09:00', '12:00', '15:00', '18:00'] as const;
export const PERCENT: Record<Plan, number> = { half: 50, seventy: 70, full: 100 };

/** What is paid first and what later. The two always make the whole. */
export const partsOf = (total: number, plan: Plan): [number, number] => { const now = Math.round((total * PERCENT[plan]) / 100); return [now, total - now]; };
/** Money as it is charged: the currency of the package, never a converted guess. */
export const real = (n: number, cur?: string) => `${(cur || 'RWF').toUpperCase()} ${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** The next Saturdays on which the photographer is free, at most half a year ahead. Today is not offered. */
export function freeSaturdays(taken: Set<string>, n = 4, from = new Date()): string[] {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1, 12), out: string[] = [];
  while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  for (let i = 0; i < 26 && out.length < n; i++, d.setDate(d.getDate() + 7)) if (!taken.has(key(d))) out.push(key(d));
  return out;
}

export type Gap = 'title' | 'start' | 'past' | 'same' | 'place' | 'invites';
/** The first thing that is still missing about the event, or null. */
export function gapOf(d: Draft, now = new Date()): Gap | null {
  if (!d.title.trim()) return 'title';
  if (!d.start) return 'start';
  if (d.day === key(now) && d.start < `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`) return 'past';
  if (d.end && d.end === d.start) return 'same';
  if (!d.studio && !d.place.trim()) return 'place';
  return d.invites === null ? 'invites' : null;
}

/** What the server reads (EventBookingRequestDTO). No amount is sent: the server takes the price of the package. */
export const payloadOf = (d: Draft, photographerId: string) => ({
  title: d.title.trim(), eventType: d.kind || undefined, eventDate: d.day, startTime: `${d.start}:00`, endTime: d.end ? `${d.end}:00` : undefined, location: d.studio ? undefined : d.place.trim(), maxGuests: parseInt(d.guests, 10) || undefined, notes: d.notes.trim() || undefined,
  photographerId, packageId: d.packageId, serviceType: d.studio ? ('STUDIO' as const) : ('OUTDOOR' as const), escrowPercentage: PERCENT[d.plan], allowWishInvites: d.invites === true, ...(d.organizer.trim() ? { eventOrganizer: d.organizer.trim() } : {}),
});

/** One booking that was begun is kept on the phone, for whoever wants to think about it overnight. A day that has passed is not offered again. */
const KEPT = 'booking.begun';
export async function readBegun(photographerId: string, today: string): Promise<Draft | null> {
  try {
    const x = JSON.parse((await storage.get(KEPT)) ?? 'null') as { id?: string; d?: Partial<Draft> } | null;
    if (!x || x.id !== photographerId || !x.d) return null;
    return { ...EMPTY, ...x.d, day: x.d.day && x.d.day >= today ? x.d.day : '' };
  } catch { return null; }
}
export const keepBegun = (id: string, d: Draft) => storage.set(KEPT, JSON.stringify({ id, d: { ...d, notes: d.notes.slice(0, 600) } })).catch(() => {});
export const forgetBegun = () => storage.remove(KEPT).catch(() => {});

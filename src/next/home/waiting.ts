/**
 * What waits for somebody, in the order it matters. The same rules as on the website (app/look/home/waiting.ts there), plain and without screen
 * or server, so they can be tested. Nothing here decides who may do what: it only gathers what the server already said.
 */
import type { PendingPayment } from '@/features/analytics/api';
import { isLiveNow, payable, remaining } from '@/features/client/homeModel';
import { isDeal, type Deal, type NoDeal } from '@/features/deal/model';
import type { EventItem } from '@/features/events/types';
import type { GalleryItem } from '@/features/gallery/api';
import type { PhotographerOpportunity } from '@/features/hybrid/types';
import type { Photobook } from '@/features/photobooks/api';
import { nextAction } from '@/features/photobooks/model';
import { bucketOf, byStart, eventDay, parseDayKey } from '@/features/photographer/schedule';

export type Kind = 'live' | 'wallet' | 'pay' | 'request' | 'booking' | 'sign' | 'bookPay' | 'bookLook' | 'bookEdit' | 'deliver' | 'publish' | 'letters' | 'bookSend' | 'proofAgain' | 'proof';
export type Waits = {
  kind: Kind; id: string;
  /** What it is about: an event, a book, a person. */
  name: string;
  href?: string; picture?: string; amount?: number; count?: number; date?: string; payment?: PendingPayment;
  /** When the chance to answer ends. */
  until?: string;
};
export type Who = 'client' | 'organizer' | 'photographer';

export const daysTo = (day: string, today: string) => Math.round((parseDayKey(day).getTime() - parseDayKey(today).getTime()) / 864e5);
const over = (e: EventItem) => { const b = bucketOf(e); return b === 'completed' || b === 'cancelled'; };
export const liveAt = (id: string) => `/(public)/events/live-stream?id=${id}`;

/** The days to come, soonest first. Something that is live now stands before everything else. */
export function comingUp(events: readonly EventItem[], today: string): EventItem[] {
  return events.filter((e) => e.id && !over(e) && ((eventDay(e) ?? '') >= today || isLiveNow(e))).sort((a, b) => Number(isLiveNow(b)) - Number(isLiveNow(a)) || byStart(a, b));
}

type Known = {
  who: Who; today: string; events: readonly EventItem[];
  books?: readonly Photobook[]; received?: readonly Photobook[]; requests?: readonly PhotographerOpportunity[];
  /** Only when they could be read: a wrong reminder is worse than none. */
  albums?: readonly GalleryItem[];
  dues?: readonly PendingPayment[]; deal?: Deal | NoDeal | null; letters?: number; kyc?: string; walletHeld?: boolean;
};

const RANK: Kind[] = ['live', 'wallet', 'pay', 'request', 'booking', 'sign', 'bookPay', 'bookLook', 'bookEdit', 'deliver', 'publish', 'letters', 'bookSend', 'proofAgain', 'proof'];
const CLOSED = new Set(['APPROVED', 'REJECTED', 'DECLINED', 'EXPIRED']);

export function waitingFor(k: Known): Waits[] {
  const out: Waits[] = [], photographer = k.who === 'photographer';
  for (const e of k.events) {
    const id = String(e.id ?? ''), day = eventDay(e) ?? '', about = { id, name: e.title ?? '', picture: e.coverImage, href: `/event/${id}` };
    if (!id) continue;
    if (isLiveNow(e) && !over(e)) out.push({ ...about, kind: 'live', href: k.who === 'client' ? liveAt(id) : about.href });
    else if (photographer && bucketOf(e) === 'pending' && day >= k.today) out.push({ ...about, kind: 'booking', date: day });
    else if (k.who === 'organizer' && e.published === false && !over(e) && day >= k.today) out.push({ ...about, kind: 'publish', date: day });
    // Only for the last two months, and never after an album exists.
    else if (photographer && k.albums && day && bucketOf(e) === 'completed' && e.albumDelivered !== true && daysTo(k.today, day) <= 60 && !k.albums.some((a) => a.eventId === id)) out.push({ ...about, kind: 'deliver', date: day });
  }
  const dues = photographer ? [] : payable(k.dues ?? []);
  if (dues.length) out.push({ kind: 'pay', id: dues[0].id, name: dues[0].eventName, amount: dues.reduce((s, p) => s + remaining(p), 0), count: dues.length, payment: dues.length === 1 ? dues[0] : undefined, href: '/payments' });
  for (const r of k.requests ?? []) if (!CLOSED.has((r.status ?? '').toUpperCase())) out.push({ kind: 'request', id: r.candidateId, name: r.eventTitle || r.eventType || '', href: `/bookings?tab=opportunities&candidate=${encodeURIComponent(r.candidateId)}`, date: r.eventDate?.slice(0, 10), until: r.responseDeadlineAt });
  if (isDeal(k.deal) && k.deal.status === 'OPEN' && k.deal.canSign) out.push({ kind: 'sign', id: k.deal.id, name: k.deal.eventTitle, href: `/contract/${k.deal.id}` });
  for (const b of k.books ?? []) {
    const next = nextAction(b, 'mine', (b.mediaCount ?? 0) > 0), kind: Kind | null = next === 'review' ? 'bookLook' : next === 'pay' ? 'bookPay' : next === 'send' ? 'bookSend' : null;
    if (kind) out.push({ kind, id: String(b.id), name: b.name, href: `/photobook/${b.id}`, picture: b.previews?.[0] ?? b.coverImage });
  }
  for (const b of k.received ?? []) if (['edit', 'resubmit'].includes(nextAction(b, 'received', true))) out.push({ kind: 'bookEdit', id: String(b.id), name: b.name, href: `/photobook/${b.id}?received=1`, picture: b.previews?.[0] ?? b.coverImage });
  if (k.letters) out.push({ kind: 'letters', id: 'letters', name: '', count: k.letters, href: '/inbox' });
  const proof = k.kyc?.toUpperCase();
  if (proof === 'REJECTED') out.push({ kind: 'proofAgain', id: 'proof', name: '', href: '/kyc' });
  else if (proof !== undefined && proof !== 'APPROVED' && proof !== 'PENDING') out.push({ kind: 'proof', id: 'proof', name: '', href: '/kyc' });
  if (k.walletHeld) out.push({ kind: 'wallet', id: 'wallet', name: '', href: '/wallet' });
  return out.sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind) || (a.until ?? a.date ?? '').localeCompare(b.until ?? b.date ?? ''));
}

import type { EventItem } from '@/features/events/types';
import { comingUp, daysTo, waitingFor } from './waiting';
import { named } from './named';
import { HOME_WORDS } from './words';

const TODAY = '2027-01-10', event = (x: Partial<EventItem>): EventItem => ({ id: '1', title: 'Wedding', eventDate: '2027-01-12', status: 'UPCOMING', bookingStatus: 'ACCEPTED', ...x }) as EventItem;
const kinds = (x: Parameters<typeof waitingFor>[0]) => waitingFor(x).map((y) => y.kind);

describe('what waits', () => {
  it('puts what is live first, then money, then answers', () => {
    const list = waitingFor({ who: 'client', today: TODAY, letters: 2, kyc: 'NONE', events: [event({ status: 'ONGOING' as EventItem['status'], eventDate: TODAY })], dues: [{ id: 'p', eventName: 'Gusaba', photographerName: 'A', amount: 100, paidAmount: 40, status: 'pending' }] });
    expect(list.map((x) => x.kind)).toEqual(['live', 'pay', 'letters', 'proof']);
    expect(list[1]).toMatchObject({ amount: 60, count: 1, name: 'Gusaba' }); expect(list[1].payment?.id).toBe('p');
  });
  it('sends several payments to their page, not one of them to the till', () => {
    const due = { eventName: 'A', photographerName: 'B', amount: 10, paidAmount: 0, status: 'pending' as const };
    expect(waitingFor({ who: 'client', today: TODAY, events: [], dues: [{ id: 'a', ...due }, { id: 'b', ...due }] })[0]).toMatchObject({ amount: 20, count: 2, payment: undefined, href: '/payments' });
  });
  it('never shows a photographer what clients owe, and never asks twice for an album', () => {
    const done = event({ id: '7', eventDate: '2027-01-02', status: 'COMPLETED' as EventItem['status'] }), base = { who: 'photographer' as const, today: TODAY, events: [done], dues: [{ id: 'p', eventName: 'G', photographerName: 'A', amount: 9, paidAmount: 0, status: 'pending' as const }] };
    expect(kinds({ ...base, albums: [] })).toEqual(['deliver']);
    expect(kinds({ ...base, albums: [{ id: 'x', name: 'x', eventId: '7' }] })).toEqual([]);
    expect(kinds(base)).toEqual([]);
    expect(kinds({ ...base, albums: [], events: [{ ...done, eventDate: '2026-10-01' }] })).toEqual([]);
  });
  it('asks for a signature only from somebody who can sign', () => {
    const deal = { id: 'd', number: '1', status: 'OPEN' as const, required: true, party: 'CLIENT' as const, eventId: '1', eventTitle: 'Gusaba', sha256: '', text: { en: '', fr: '', es: '' }, signatures: [], canSign: true };
    expect(kinds({ who: 'client', today: TODAY, events: [], deal })).toEqual(['sign']);
    expect(kinds({ who: 'client', today: TODAY, events: [], deal: { ...deal, canSign: false } })).toEqual([]);
    expect(kinds({ who: 'client', today: TODAY, events: [], deal: { status: 'NONE', required: false } })).toEqual([]);
  });
  it('leaves out requests that are answered or over', () => {
    const ask = { candidateId: 'c', matchRequestId: '', eventId: '', eventTitle: 'Party', eventDate: '2027-01-20', startTime: '' };
    expect(kinds({ who: 'photographer', today: TODAY, events: [], requests: [{ ...ask, status: 'INVITED' as never }, { ...ask, candidateId: 'e', status: 'EXPIRED' as never }] })).toEqual(['request']);
  });
  it('says nothing about identity when it is being checked, or when it is not theirs to prove', () => {
    for (const kyc of ['PENDING', 'APPROVED', undefined]) expect(kinds({ who: 'client', today: TODAY, events: [], kyc })).toEqual([]);
    expect(kinds({ who: 'client', today: TODAY, events: [], kyc: 'REJECTED' })).toEqual(['proofAgain']);
  });
  it('orders the days to come, live ones before all others', () => {
    const list = comingUp([event({ id: 'b', eventDate: '2027-01-20' }), event({ id: 'a' }), event({ id: 'old', eventDate: '2027-01-01' }), event({ id: 'no', bookingStatus: 'CANCELLED' }), event({ id: 'on', eventDate: '2027-01-09', status: 'ONGOING' as EventItem['status'] })], TODAY);
    expect(list.map((e) => e.id)).toEqual(['on', 'a', 'b']); expect(daysTo('2027-01-12', TODAY)).toBe(2);
  });
});

it('writes names with capitals and leaves the small words small', () => {
  expect(named('gusaba of diane and yves')).toBe('Gusaba of Diane and Yves');
  expect(named('the party, for my mother')).toBe('The Party, For My Mother');
  expect(named('fête de la musique')).toBe('Fête de la Musique');
  expect(named("BK arena, kigali")).toBe('BK Arena, Kigali');
  expect(named(null)).toBe('');
});

it('says everything at home in the three languages', () => {
  const walk = (x: unknown, y: unknown, at: string): void => {
    if (typeof x === 'object' && x) { expect({ at, keys: Object.keys(y as object) }).toEqual({ at, keys: Object.keys(x) }); for (const k of Object.keys(x)) walk((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k], `${at}.${k}`); return; }
    expect({ at, kind: typeof y }).toEqual({ at, kind: typeof x });
    const said = typeof y === 'function' ? String((y as (...a: unknown[]) => unknown)(3, 'Keza')) : String(y);
    expect(said).not.toBe(''); expect(said).not.toMatch(/[\u2013\u2014]/);
  };
  for (const words of Object.values(HOME_WORDS)) walk(HOME_WORDS.en, words, '');
});

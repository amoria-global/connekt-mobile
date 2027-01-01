import { PHONE_WORDS } from '../words/phone';
import { EVENT_WORDS } from '../words/events';
import { stepsOf } from './next';

const e = (x: object) => ({ id: '1', title: 'Gusaba', eventDate: '2027-05-01', ...x });

describe('what the owner of an event can do now', () => {
  it('asks for a photographer while nobody has been booked', () => expect(stepsOf(e({ status: 'UPCOMING', bookingMode: 'DIRECT' }), false)).toEqual(['post', 'open']));
  it('has nothing pressing once somebody is booked, or when it is over', () => {
    expect(stepsOf(e({ status: 'UPCOMING', photographerName: 'Lume' }), false)).toEqual(['open']);
    expect(stepsOf(e({ status: 'COMPLETED' }), false)).toEqual(['open']);
  });
  it('leads to the answers of photographers', () => {
    expect(stepsOf(e({ status: 'CANDIDATES_AVAILABLE', bookingMode: 'HYBRID' }), false)[0]).toBe('choose');
    expect(stepsOf(e({ status: 'HYBRID_TIMEOUT', bookingMode: 'HYBRID' }), false)[0]).toBe('ended');
  });
  it('goes on with a draft before anything else', () => expect(stepsOf(e({ status: 'DRAFT', bookingMode: 'HYBRID' }), false)).toEqual(['draft', 'open']));
  it('puts what is on air first: a client watches, an organizer leads', () => {
    const live = e({ status: 'ONGOING', streamStatus: 'live', photographerName: 'Lume', hasLiveStream: true });
    expect(stepsOf(live, false)[0]).toBe('watch');
    expect(stepsOf(live, true)[0]).toBe('control');
  });
});

describe('words', () => {
  const walk = (a: unknown, b: unknown, at: string): void => {
    expect([at, typeof b]).toEqual([at, typeof a]);
    if (a && typeof a === 'object') for (const k of Object.keys(a)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${at}.${k}`);
    if (typeof b === 'string') { expect(b.trim()).not.toBe(''); expect([at, /[–—]/.test(b)]).toEqual([at, false]); }
  };
  it.each(['fr', 'es'] as const)('are all there in %s', (l) => { walk(PHONE_WORDS.en, PHONE_WORDS[l], 'phone'); walk(EVENT_WORDS.en, EVENT_WORDS[l], 'events'); });
});

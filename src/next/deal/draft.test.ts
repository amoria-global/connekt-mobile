import { EMPTY, forgetBegun, freeSaturdays, gapOf, keepBegun, partsOf, payloadOf, readBegun, type Draft } from './draft';

const mockKept = new Map<string, string>();
jest.mock('@/services/storage', () => ({ storage: { get: async (k: string) => mockKept.get(k) ?? null, set: async (k: string, v: string) => void mockKept.set(k, v), remove: async (k: string) => void mockKept.delete(k) } }));

const full: Draft = { ...EMPTY, day: '2027-02-06', packageId: 'k2', title: ' Wedding of Aline and Eric ', start: '15:00', place: 'Kigali', invites: false };
describe('a booking', () => {
  it('splits the price so that both parts make the whole', () => {
    expect(partsOf(100001, 'half')).toEqual([50001, 50000]);
    expect(partsOf(80000, 'seventy')).toEqual([56000, 24000]);
    expect(partsOf(80000, 'full')).toEqual([80000, 0]);
  });
  it('offers only Saturdays that are free, never today', () => {
    expect(freeSaturdays(new Set(['2027-01-09']), 3, new Date(2027, 0, 2, 8))).toEqual(['2027-01-16', '2027-01-23', '2027-01-30']);
  });
  it('asks for one missing thing after the other', () => {
    expect(gapOf({ ...full, title: ' ' })).toBe('title');
    expect(gapOf({ ...full, start: '' })).toBe('start');
    expect(gapOf({ ...full, end: '15:00' })).toBe('same');
    expect(gapOf({ ...full, place: '' })).toBe('place');
    expect(gapOf({ ...full, place: '', studio: true })).toBeNull();
    expect(gapOf({ ...full, invites: null })).toBe('invites');
    expect(gapOf({ ...full, day: '2027-02-06', start: '09:00' }, new Date(2027, 1, 6, 10))).toBe('past');
    expect(gapOf(full)).toBeNull();
  });
  it('sends what was chosen and never an amount', () => {
    const p = payloadOf({ ...full, end: '01:00', guests: '120', plan: 'seventy' }, 'x1');
    expect(p).toMatchObject({ title: 'Wedding of Aline and Eric', eventDate: '2027-02-06', startTime: '15:00:00', endTime: '01:00:00', maxGuests: 120, escrowPercentage: 70, allowWishInvites: false, serviceType: 'OUTDOOR', photographerId: 'x1', packageId: 'k2' });
    expect(Object.keys(p).some((k) => /price|amount/i.test(k))).toBe(false);
  });
  it('keeps one begun booking, and drops a day that has passed', async () => {
    await keepBegun('x1', full);
    expect(await readBegun('x1', '2027-02-01')).toMatchObject({ day: '2027-02-06', packageId: 'k2' });
    expect(await readBegun('x1', '2027-03-01')).toMatchObject({ day: '', packageId: 'k2' });
    expect(await readBegun('x2', '2027-02-01')).toBeNull();
    await forgetBegun();
    expect(await readBegun('x1', '2027-02-01')).toBeNull();
  });
});

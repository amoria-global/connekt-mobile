import { ANYBODY, askOf, inTurn, saturdays } from './ask';

describe('asking for a photographer', () => {
  it('asks for nothing when nothing is chosen', () => {
    expect(Object.values(askOf(ANYBODY, '  ')).every((v) => v === undefined)).toBe(true);
  });
  it('says the currency with a budget, or the server would read francs as dollars', () => {
    expect(askOf({ ...ANYBODY, budget: 'moderate' }, '')).toMatchObject({ minPrice: 50000, maxPrice: 150000, priceCurrency: 'RWF' });
  });
  it('sends the day, the rating and the order the server knows', () => {
    expect(askOf({ ...ANYBODY, on: '2027-02-06', rating: '4.5', order: 'most_jobs' }, 'Lume')).toMatchObject({ availableOn: '2027-02-06', minRating: 4.5, sort: 'jobs', search: 'Lume' });
  });
  it('gives everybody a turn: the same order all day, another one on another day', () => {
    const list = 'abcdefgh'.split('').map((id) => ({ id })), at = (d: number) => inTurn(list, d).map((x) => x.id).join('');
    expect(at(20820)).toBe(at(20820));
    expect(new Set([1, 2, 3, 4, 5].map((d) => at(20820 + d))).size).toBeGreaterThan(1);
    expect([...at(20820)].sort().join('')).toBe('abcdefgh');
  });
  it('finds the two next Saturdays, also on a Saturday', () => {
    const [a, b] = saturdays(new Date(2027, 0, 1)), [c] = saturdays(new Date(2027, 0, 2));
    expect([a.getDate(), b.getDate(), c.getDate()]).toEqual([2, 9, 2]);
  });
});

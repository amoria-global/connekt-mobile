import { searchPolicy, searchTerms, splitByTerms } from './searchPolicy';

const sections = [
  { id: 'a', title: 'Cost and Fees', content: 'Platform fees apply to every sale. Refunds follow the policy.' },
  { id: 'b', title: 'Refund Policy', content: 'You can ask for a refund within 7 days.' },
  { id: 'c', title: 'Cookies', content: 'We use cookies to remember your preferences.' },
];

describe('policy search', () => {
  it('returns nothing for an empty or blank query', () => {
    expect(searchPolicy(sections, '')).toEqual([]);
    expect(searchPolicy(sections, '   ')).toEqual([]);
  });
  it('ranks a title match above a body match', () => {
    expect(searchPolicy(sections, 'refund').map((h) => h.index)).toEqual([1, 0]);
  });
  it('requires every word, in any order, ignoring case', () => {
    expect(searchPolicy(sections, 'FEES sale').map((h) => h.index)).toEqual([0]);
    expect(searchPolicy(sections, 'fees cookies')).toEqual([]);
  });
  it('ignores accents', () => {
    expect(searchPolicy([{ title: 'Café', content: 'x' }], 'cafe')).toHaveLength(1);
  });
  it('builds a snippet around the first match', () => {
    const [hit] = searchPolicy(sections, 'preferences');
    expect(hit.snippet).toContain('preferences');
  });
  it('splits text into matching runs', () => {
    expect(splitByTerms('Refund in 7 days', searchTerms('refund'))).toEqual([
      { text: 'Refund', match: true },
      { text: ' in 7 days', match: false },
    ]);
  });
});

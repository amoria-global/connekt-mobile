import { TERMS_SECTIONS } from './termsOfService';

describe('terms of service content', () => {
  it('carries the referral program as its own section, with the tiers', () => {
    const s = TERMS_SECTIONS.find((x) => x.id === 'referral-program');
    expect(s?.title).toBe('Referral program');
    expect(s?.content).toContain('0-9 referrals: 70%');
    expect(s?.content).toContain('40 referrals: 90%');
  });
  it('keeps Intellectual Property under its own id', () => {
    expect(TERMS_SECTIONS.find((x) => x.id === 'intellectual-property')?.title).toBe('Intellectual Property');
  });
  it('has unique section ids', () => {
    const ids = TERMS_SECTIONS.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

import { DEFAULT_DEPOSIT_OPTION, depositPercent } from './depositPlan';

describe('deposit plan (BKG-15)', () => {
  it('defaults to 50% and keeps 100% and 70% as visible choices', () => {
    expect(depositPercent(DEFAULT_DEPOSIT_OPTION)).toBe(50);
    expect(depositPercent('full')).toBe(100);
    expect(depositPercent('seventy')).toBe(70);
  });
});

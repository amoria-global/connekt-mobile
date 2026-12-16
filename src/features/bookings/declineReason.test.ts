import { DECLINE_REASON_CHIPS, declineReason } from './declineReason';

describe('declineReason (BKG-20)', () => {
  it('is optional: nothing chosen and nothing typed is no reason', () => {
    expect(declineReason(null, '   ')).toBeUndefined();
  });
  it('uses the chip, and a typed note wins over it', () => {
    expect(declineReason(DECLINE_REASON_CHIPS[0], '')).toBe(DECLINE_REASON_CHIPS[0]);
    expect(declineReason(DECLINE_REASON_CHIPS[0], ' Away that week ')).toBe('Away that week');
  });
  it('caps a long note', () => {
    expect(declineReason(null, 'x'.repeat(500))).toHaveLength(300);
  });
});

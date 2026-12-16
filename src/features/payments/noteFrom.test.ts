import { noteFrom } from './CheckoutSheet';

jest.mock('@/features/photos/api', () => ({ getPublicPaymentStatus: jest.fn() }));

describe('noteFrom', () => {
  it('trims, drops a blank note and caps at 500', () => {
    expect(noteFrom('  hi  ')).toBe('hi');
    expect(noteFrom('   ')).toBeUndefined();
    expect(noteFrom('x'.repeat(600))).toHaveLength(500);
  });
});

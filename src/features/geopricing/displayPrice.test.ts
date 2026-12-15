import { applyEffectivePrice } from './displayPrice';

describe('applyEffectivePrice (EVT-04)', () => {
  const paid = { streamFee: 5000, price: 0, streamFeeCurrencyAbbreviation: 'RWF' };
  const free = { streamFee: 0, price: 0, streamFeeCurrencyAbbreviation: 'RWF' };

  it('a region set to free is free, not the default fee', () => {
    expect(applyEffectivePrice(paid, { price: 0 })).toMatchObject({ streamFee: 0, price: 0 });
  });
  it('a region with a price on a default-free event is paid, in the region currency', () => {
    expect(applyEffectivePrice(free, { price: 5, currencyAbbreviation: 'USD' })).toMatchObject({ streamFee: 5, streamFeeCurrencyAbbreviation: 'USD' });
  });
  it('keeps the default when the lookup did not answer or the place is blocked', () => {
    expect(applyEffectivePrice(paid, null)).toBe(paid);
    expect(applyEffectivePrice(paid, { price: null })).toBe(paid);
    expect(applyEffectivePrice(paid, { price: 0, block: { unknown: false, message: 'x' } })).toBe(paid);
  });
});

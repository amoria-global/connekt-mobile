import { withoutExtraPrices } from './api';

describe('package update payload', () => {
  it('leaves the extra photo and video prices out and keeps the rest', () => {
    const p = withoutExtraPrices({ packageName: 'Gold', price: 1, extraPhotoPrice: 0, extraVideoPrice: 0 });
    expect('extraPhotoPrice' in p).toBe(false);
    expect('extraVideoPrice' in p).toBe(false);
    expect(p.packageName).toBe('Gold');
  });
});

import { alreadyPurchasedIds } from './alreadyPurchased';

describe('alreadyPurchasedIds', () => {
  it('reads the ids from a 409 refusal body', () => {
    expect(alreadyPurchasedIds({ status: 409, message: 'x', body: { alreadyPurchased: ['a', 'b'] } })).toEqual(['a', 'b']);
  });
  it('is empty for any other error', () => {
    expect(alreadyPurchasedIds(new Error('boom'))).toEqual([]);
    expect(alreadyPurchasedIds({ status: 400, body: {} })).toEqual([]);
    expect(alreadyPurchasedIds({ body: { alreadyPurchased: 'nope' } })).toEqual([]);
    expect(alreadyPurchasedIds(null)).toEqual([]);
  });
});

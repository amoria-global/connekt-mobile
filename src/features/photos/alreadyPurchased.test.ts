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

import { isAlbumArchivedRefusal } from './alreadyPurchased';

describe('isAlbumArchivedRefusal', () => {
  it('knows the code, and the plain message from an older server', () => {
    expect(isAlbumArchivedRefusal({ body: { code: 'ALBUM_ARCHIVED' } })).toBe(true);
    expect(isAlbumArchivedRefusal({ body: { errorCode: 'ALBUM_ARCHIVED' } })).toBe(true);
    expect(isAlbumArchivedRefusal({ message: 'This album is archived' })).toBe(true);
  });
  it('is false for anything else', () => {
    expect(isAlbumArchivedRefusal({ message: 'Payment failed' })).toBe(false);
    expect(isAlbumArchivedRefusal(null)).toBe(false);
  });
});

import { api } from '@/api/client';
import { getAlbumByCode } from './api';
import { isArchivedRefusal } from './archivedRefusal';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));

/**
 * A right code for an archived free album used to read as "invalid code or album not found". The screen now tells the
 * two apart, with neutral wording (native builds may not point anyone to a purchase).
 */
describe('isArchivedRefusal', () => {
  const get = api.get as jest.Mock;
  beforeEach(() => get.mockReset());

  it('recognises the archived refusal the server sends for a code lookup', async () => {
    get.mockResolvedValue({ action: 0, message: 'This album is archived.' });
    const error = await getAlbumByCode('pyvmp8j8h7kwh').catch((e) => e);
    expect(isArchivedRefusal(error)).toBe(true);
  });

  it('does not take a wrong code for an archived album', async () => {
    get.mockResolvedValue({ action: 0, message: 'That code did not match an album.' });
    const error = await getAlbumByCode('nope').catch((e) => e);
    expect(isArchivedRefusal(error)).toBe(false);
    expect(isArchivedRefusal(null)).toBe(false);
    expect(isArchivedRefusal(new Error('network down'))).toBe(false);
  });
});

/**
 * Every failed lookup used to read "Invalid invite code or album not found": a right code with no signal was told to
 * retype it. The reason is told apart now, and the archived marker is read under either key the server uses.
 */
import { albumLookupFailure } from './archivedRefusal';

describe('albumLookupFailure', () => {
  it('knows an archived album, by either key or by the message', () => {
    expect(albumLookupFailure({ status: 400, message: 'x', body: { code: 'ALBUM_ARCHIVED' } })).toBe('archived');
    expect(albumLookupFailure({ status: 400, message: 'x', body: { errorCode: 'ALBUM_ARCHIVED' } })).toBe('archived');
    expect(albumLookupFailure({ status: 404, message: 'This album is archived.' })).toBe('archived');
    expect(isArchivedRefusal({ status: 400, message: 'x', body: { errorCode: 'ALBUM_ARCHIVED' } })).toBe(true);
  });

  it('tells a person with no signal or a server in trouble that the code is not at fault', () => {
    for (const status of [0, 408, 500, 502, 503, 504]) expect(albumLookupFailure({ status, message: 'x' })).toBe('unreachable');
    expect(albumLookupFailure(new TypeError('JSON Parse error'))).toBe('unreachable');
    expect(albumLookupFailure(undefined)).toBe('unreachable');
  });

  it('tells a person who tried too often to wait', () => {
    expect(albumLookupFailure({ status: 429, message: 'Too many attempts.' })).toBe('tooMany');
  });

  it('keeps "invalid code" for a code the server answered and did not match', () => {
    expect(albumLookupFailure({ status: 404, message: 'That code did not match an album.' })).toBe('badCode');
    expect(albumLookupFailure({ status: 400, message: 'Invalid code' })).toBe('badCode');
    expect(albumLookupFailure({ status: 403, message: 'No' })).toBe('badCode');
  });
});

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

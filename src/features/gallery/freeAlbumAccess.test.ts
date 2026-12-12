import { api } from '@/api/client';
import { createFreeAlbum } from './api';
import { getPublicFreeAlbum } from '@/features/photos/api';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));

/** Free albums are private (access code, optionally one emailed recipient) or public (the link alone). */
describe('createFreeAlbum access mode', () => {
  const post = api.post as jest.Mock;
  let fields: Record<string, string> = {};
  beforeEach(() => {
    fields = {};
    jest.spyOn(FormData.prototype, 'append').mockImplementation(function (k: string, v: unknown) { fields[k] = String(v); });
    post.mockReset();
    post.mockResolvedValue({ action: 1, data: { id: 'a1', accessCode: '123456' } });
  });
  const sent = () => fields;

  it('a private album with an email sends the mode and the recipient, then emails the invitation', async () => {
    await createFreeAlbum({ title: 'Wedding', accessMode: 'PRIVATE', recipientEmail: ' a@b.co ' });
    expect(sent()).toMatchObject({ accessMode: 'PRIVATE', recipientEmail: 'a@b.co' });
    expect(post).toHaveBeenCalledWith('/photographer/albums/a1/send-free', {});
  });

  it('a private album with no email is shared by code, so nothing is emailed', async () => {
    await createFreeAlbum({ title: 'Wedding', accessMode: 'PRIVATE', recipientEmail: '' });
    expect(sent().recipientEmail).toBeUndefined();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('a public album sends no recipient and emails nobody', async () => {
    await createFreeAlbum({ title: 'Wedding', accessMode: 'PUBLIC' });
    expect(sent()).toMatchObject({ accessMode: 'PUBLIC' });
    expect(sent().recipientEmail).toBeUndefined();
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe('getPublicFreeAlbum', () => {
  const get = api.get as jest.Mock;
  beforeEach(() => get.mockReset());

  it('reads the photos from the open route without any code check', async () => {
    get.mockResolvedValue({ action: 1, data: { id: 'a1', title: 'T', photos: [{ id: 'p1', url: 'u', thumbnailUrl: 't' }] } });
    const album = await getPublicFreeAlbum('pabc');
    expect(get).toHaveBeenCalledWith('/public/albums/free/public/pabc');
    expect(album.albumId).toBe('a1');
    expect(album.photos).toHaveLength(1);
  });

  it('throws a not found for a link that is not a public album', async () => {
    get.mockResolvedValue({ action: 0, message: 'This album link is not valid.' });
    await expect(getPublicFreeAlbum('nope')).rejects.toMatchObject({ status: 404 });
  });
});

import { api } from '@/api/client';
import { AlbumPhotosMissing, createFreeAlbum, createPaidAlbum, finishAlbum } from './api';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));

const post = api.post as jest.Mock;
const photo = (n: number) => ({ uri: `file:///p${n}.jpg`, name: `p${n}.jpg`, type: 'image/jpeg' });
const photos = [1, 2, 3, 4, 5].map(photo);
let refuse: string[] = [];
let current = '';
const uploads: string[] = [];
const created = () => post.mock.calls.filter(([p]) => ['/photographer/albums/free', '/photographer/albums/paid'].includes(p)).length;

beforeEach(() => {
  refuse = ['p2.jpg', 'p4.jpg'];
  uploads.length = 0;
  jest.restoreAllMocks();
  jest.spyOn(FormData.prototype, 'append').mockImplementation(function (k: string, v: unknown) {
    if (k === 'file') current = (v as { name: string }).name;
  });
  post.mockReset();
  post.mockImplementation(async (path: string) => {
    if (!path.endsWith('/images')) return { action: 1, data: { id: 'album-1', accessCode: 'CODE', inviteCode: 'INV' } };
    uploads.push(current);
    if (current === 'p4.jpg' && refuse.includes('p4.jpg')) throw { status: 0, message: 'Network error' };
    return refuse.includes(current) ? { action: 0, message: 'Too small.' } : { action: 1 };
  });
});

const missing = async (p: Promise<unknown>) => p.then(() => { throw new Error('should have stopped'); }, (e) => e as AlbumPhotosMissing);

describe('an album whose photos did not all go up', () => {
  it('sends every photo, keeps the album, and says which ones are missing', async () => {
    const e = await missing(createFreeAlbum({ title: 'Wedding', images: photos as never }));
    expect(e).toBeInstanceOf(AlbumPhotosMissing);
    expect(uploads).toHaveLength(5);
    expect(e.album.id).toBe('album-1');
    expect(e.upload.failed.map((f) => f.image.uri)).toEqual([photos[1].uri, photos[3].uri]);
  });

  it('trying again sends only the missing photos to the same album', async () => {
    const e = await missing(createFreeAlbum({ title: 'Wedding', images: photos as never }));
    uploads.length = 0;
    refuse = [];
    await finishAlbum(e.album, e.upload.failed.map((f) => f.image), e.terms);
    expect(uploads).toEqual(['p2.jpg', 'p4.jpg']);
    expect(created()).toBe(1);
  });

  it('a paid album is published only after its photos are complete, still as one album', async () => {
    const e = await missing(createPaidAlbum({ title: 'Wedding', pricePerImage: '2000', currencyId: 'c', images: photos as never }));
    const published = () => post.mock.calls.filter(([p]) => String(p).includes('/publish')).length;
    expect(published()).toBe(0);
    refuse = [];
    const done = await finishAlbum(e.album, e.upload.failed.map((f) => f.image), e.terms);
    expect(published()).toBe(1);
    expect(done.published).toBe(true);
    expect(created()).toBe(1);
  });
});

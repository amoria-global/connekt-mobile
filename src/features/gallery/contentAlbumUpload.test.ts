import { api } from '@/api/client';
import { createContentAlbum } from './api';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));
jest.mock('@/utils/upload', () => ({ appendFile: jest.fn(async (form: { append: (k: string, v: string) => void }, field: string, f: { name: string }) => form.append(field, f.name)) }));

const img = (n: number) => ({ uri: `file:///${n}.jpg`, name: `${n}.jpg`, type: 'image/jpeg' });

/** Thirty good photos in one request were over the server's 50 MB limit. */
it('creates the album with one photo, sends the others one by one, and names the ones that failed', async () => {
  const post = api.post as jest.Mock;
  post.mockImplementation(async (url: string) => {
    if (url.endsWith('/content')) return { action: 1, data: { id: 'a1' } };
    return post.mock.calls.length === 3 ? { action: 0, message: 'Already published by somebody else.' } : { action: 1 };
  });
  const r = await createContentAlbum({ title: 'T', category: 'NATURE', pricePerImage: 500, currencyId: 'c', images: [img(1), img(2), img(3)] });
  expect(post.mock.calls.map((c) => c[0])).toEqual(['/photographer/albums/content', '/photographer/albums/a1/images', '/photographer/albums/a1/images']);
  expect(r.id).toBe('a1');
  expect(r.failed).toEqual([{ image: img(3), message: 'Already published by somebody else.' }]);
});

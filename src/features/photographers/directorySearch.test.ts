import { execSync } from 'child_process';
import { api } from '@/api/client';
import { searchPhotographers } from './api';

jest.mock('@/api/client', () => ({ api: { get: jest.fn() }, requireOk: jest.requireActual('@/api/client').requireOk }));
const get = api.get as jest.Mock;

describe('the photographer directory', () => {
  it('asks the server for one filtered page, leaving out what is not set', async () => {
    get.mockResolvedValue({ action: 1, data: { content: [{ id: 'p1', name: 'Aline', cover: 'c.jpg', pictures: ['c.jpg', 'd.jpg'], city: 'Kigali', specialties: ['Weddings'], startingPrice: 90000, currency: 'RWF', rating: 4.5, verified: true }], totalElements: 41, totalPages: 6 } });
    const page = await searchPhotographers({ search: 'wedding & more', location: undefined, minPrice: 100, maxPrice: Infinity, sort: 'price', page: 2, size: 8 });
    expect(get).toHaveBeenCalledWith('/public/photographers/cards?search=wedding%20%26%20more&minPrice=100&sort=price&page=2&size=8');
    expect(page).toMatchObject({ total: 41, totalPages: 6 });
    expect(page.items[0]).toMatchObject({ id: 'p1', location: 'Kigali', category: 'Weddings', startingPriceCurrency: 'RWF', images: ['c.jpg', 'd.jpg'], isVerified: true });
  });
  it('a refused page is an error, not an empty directory', async () => {
    get.mockResolvedValue({ action: 0, message: 'No.' });
    await expect(searchPhotographers()).rejects.toMatchObject({ message: 'No.' });
  });
  it('nothing in the app downloads the full list any more', () => {
    const uses = execSync('git grep -l "public/photographers/list" -- src || true', { encoding: 'utf8' }).split('\n').filter((f) => f && !f.includes('directorySearch.test'));
    expect(uses).toEqual([]);
  });
});

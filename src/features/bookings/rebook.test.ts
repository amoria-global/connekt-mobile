jest.mock('@/api/client', () => ({ api: { get: jest.fn(), post: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { browseRebookPhotographers, candidateFrom, getRebookOptions, rebookEvent } from './rebook';

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;

const photographer = {
  id: 'p1',
  firstName: 'Ada',
  lastName: 'K',
  rating: 4.5,
  packages: [
    { id: 'k2', packageName: 'Gold', price: '900', currencyAbbreviation: 'USD' },
    { id: 'k1', packageName: 'Silver', price: 400, currencyAbbreviation: 'USD' },
  ],
};

describe('rebook after a decline (BKG-05)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('maps a photographer with its packages', () => {
    const c = candidateFrom(photographer, 'k1', true);
    expect(c).toMatchObject({ id: 'p1', name: 'Ada K', rating: 4.5, suggestedPackageId: 'k1', categoryMatch: true });
    expect(c.packages.map((p) => [p.id, p.price])).toEqual([['k2', 900], ['k1', 400]]);
  });

  it('reads the recommendations with the suggested package and the event defaults', async () => {
    get.mockResolvedValue({ data: { escrowPercentage: 70, notes: 'n', recommendations: [{ photographer, recommendedPackageId: 'k1', categoryMatch: true }] } });
    const o = await getRebookOptions('e1');
    expect(get).toHaveBeenCalledWith('/customer/events/e1/rebook-recommendations');
    expect(o.escrowPercentage).toBe(70);
    expect(o.candidates[0].suggestedPackageId).toBe('k1');
  });

  it('browse suggests the cheapest package', async () => {
    get.mockResolvedValue({ data: { content: [photographer] } });
    const list = await browseRebookPhotographers('e1', ' ada ');
    expect(get.mock.calls[0][0]).toBe('/customer/events/e1/rebook-browse?page=0&size=24&search=ada');
    expect(list[0].suggestedPackageId).toBe('k1');
  });

  it('posts only the new photographer and package, and treats action 0 as a failure', async () => {
    post.mockResolvedValue({ action: 1 });
    await rebookEvent('e1', { photographerId: 'p1', packageId: 'k1', escrowPercentage: 50, notes: '' });
    expect(post).toHaveBeenCalledWith('/customer/events/e1/rebook', { photographerId: 'p1', packageId: 'k1', escrowPercentage: 50, notes: undefined });
    post.mockResolvedValue({ action: 0, message: 'Photographer is busy that day' });
    await expect(rebookEvent('e1', { photographerId: 'p1', packageId: 'k1', escrowPercentage: 50 })).rejects.toMatchObject({ message: 'Photographer is busy that day' });
  });
});

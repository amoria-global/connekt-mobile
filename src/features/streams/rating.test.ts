jest.mock('@/api/client', () => ({ api: { get: jest.fn(), post: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { fetchStreamRating, submitStreamRating } from './rating';

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;

describe('stream rating (EVT-10)', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('sends the rating with the guest viewer id and a trimmed comment', async () => {
    post.mockResolvedValue({ action: 1, data: { userRating: 4, averageRating: 4.5, totalRatings: 2 } });
    const out = await submitStreamRating('evt 1', 4, '  great  ', 'viewer-1');
    expect(post).toHaveBeenCalledWith('/public/streams/evt%201/rate', { rating: 4, comment: 'great', viewerId: 'viewer-1' });
    expect(out).toMatchObject({ userRating: 4, averageRating: 4.5, totalRatings: 2 });
  });

  it('sends no comment or viewer id when there is none (signed-in account)', async () => {
    post.mockResolvedValue({ action: 1, data: {} });
    await submitStreamRating('e', 5, '   ');
    expect(post).toHaveBeenCalledWith('/public/streams/e/rate', { rating: 5 });
  });

  it('treats action 0 as a refusal and keeps the server message', async () => {
    post.mockResolvedValue({ action: 0, message: 'Watch the stream before you rate it.' });
    await expect(submitStreamRating('e', 5, '', 'v')).rejects.toMatchObject({ message: 'Watch the stream before you rate it.' });
  });

  it('reads the caller rating, and null when the read fails', async () => {
    get.mockResolvedValueOnce({ action: 1, data: { averageRating: 4.2, totalRatings: 9, userRating: 5, userRatingComment: 'x' } });
    expect(await fetchStreamRating('e', 'v')).toMatchObject({ userRating: 5, totalRatings: 9 });
    expect(get).toHaveBeenCalledWith('/public/streams/e/rating?viewerId=v');
    get.mockResolvedValueOnce({ action: 0 });
    expect(await fetchStreamRating('e')).toBeNull();
  });
});

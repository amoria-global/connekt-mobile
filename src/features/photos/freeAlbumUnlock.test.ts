jest.mock('@/api/client', () => ({ api: { post: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { getFreeAlbumUnlockQuote, startFreeAlbumUnlock } from './freeAlbumUnlock';

const post = api.post as jest.Mock;

describe('getFreeAlbumUnlockQuote (ALB-04)', () => {
  beforeEach(() => post.mockReset());

  it('asks the public quote route with the code and no session', async () => {
    post.mockResolvedValue({ action: 1, data: { fee: 5000, currency: 'RWF' } });
    const quote = await getFreeAlbumUnlockQuote('  ABC123 ');
    expect(post).toHaveBeenCalledWith('/public/albums/free/unlock-quote', { code: 'ABC123' }, { skipAuth: true });
    expect(quote).toEqual({ fee: 5000, currency: 'RWF' });
  });

  it('shows no card for an empty code and does not call the server', async () => {
    expect(await getFreeAlbumUnlockQuote('   ')).toBeNull();
    expect(post).not.toHaveBeenCalled();
  });

  it('shows no card when the server refuses, so a wrong code reveals nothing', async () => {
    post.mockResolvedValue({ action: 0, message: 'This album cannot be unlocked.' });
    expect(await getFreeAlbumUnlockQuote('ABC123')).toBeNull();
  });

  it('shows no card when no fee is configured or the fee is not a positive number', async () => {
    post.mockResolvedValue({ action: 1, data: { fee: 0, currency: 'RWF' } });
    expect(await getFreeAlbumUnlockQuote('ABC123')).toBeNull();
    post.mockResolvedValue({ action: 1, data: { fee: 'abc', currency: 'RWF' } });
    expect(await getFreeAlbumUnlockQuote('ABC123')).toBeNull();
    post.mockResolvedValue({ action: 1, data: { fee: 1000 } });
    expect(await getFreeAlbumUnlockQuote('ABC123')).toBeNull();
  });

  it('shows no card on a refusal thrown by the client (429, dropped connection)', async () => {
    post.mockRejectedValue({ status: 429, message: 'Too many attempts.' });
    expect(await getFreeAlbumUnlockQuote('ABC123')).toBeNull();
  });
});

describe('startFreeAlbumUnlock (ALB-04)', () => {
  beforeEach(() => post.mockReset());

  it('posts mobile money with the code and never an amount', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R1' } });
    const out = await startFreeAlbumUnlock(' ABC123 ', { card: false, phone: '250788000000', telecomProvider: 'mtn' });
    expect(post).toHaveBeenCalledWith(
      '/public/albums/free/unlock-payment',
      { code: 'ABC123', paymentMethod: 'MOBILE_MONEY', phone: '250788000000', telecomProvider: 'mtn' },
      { skipAuth: true },
    );
    expect(Object.keys(post.mock.calls[0][1])).not.toContain('amount');
    expect(out).toEqual({ refid: 'R1', paymentUrl: undefined });
  });

  it('card sends no phone and returns the checkout page url', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R2', paymentUrl: 'https://pay/x' } });
    const out = await startFreeAlbumUnlock('ABC123', { card: true });
    expect(post.mock.calls[0][1]).toEqual({ code: 'ABC123', paymentMethod: 'CARD' });
    expect(out.paymentUrl).toBe('https://pay/x');
  });

  it('keeps the whole answer on a refusal so AMBIGUOUS and IN_PROGRESS are never offered as a retry', async () => {
    post.mockResolvedValue({ action: 0, code: 'AMBIGUOUS', message: 'unsure' });
    await expect(startFreeAlbumUnlock('A', { card: true })).rejects.toMatchObject({ body: { code: 'AMBIGUOUS' } });
    post.mockResolvedValue({ action: 0, code: 'IN_PROGRESS', message: 'already' });
    await expect(startFreeAlbumUnlock('A', { card: true })).rejects.toMatchObject({ body: { code: 'IN_PROGRESS' } });
  });
});

describe('startFreeAlbumUnlock routing (MNY-23)', () => {
  beforeEach(() => post.mockReset());
  it('forwards the chosen country and the return link on a card', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R5', paymentUrl: 'https://pay/z' } });
    await startFreeAlbumUnlock('ABC123', { card: true, country: 'TZ', redirectUrl: 'connekt://payment-callback' });
    expect(post.mock.calls[0][1]).toEqual({ code: 'ABC123', paymentMethod: 'CARD', country: 'TZ', redirectUrl: 'connekt://payment-callback' });
  });
});

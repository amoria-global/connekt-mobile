import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ownerArchivedMessage } from './archivedCopy';

jest.mock('@/api/client', () => ({ api: { post: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { startGalleryRestore } from './restore';

const post = api.post as jest.Mock;

describe('startGalleryRestore (ALB-02)', () => {
  beforeEach(() => post.mockReset());

  it('posts mobile money to the album restore route and returns the refid', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R1' } });
    const out = await startGalleryRestore('alb 1', { card: false, phone: '250788000000', telecomProvider: 'mtn' });
    expect(post).toHaveBeenCalledWith('/photographer/albums/alb%201/restore-payment', {
      paymentMethod: 'MOBILE_MONEY',
      phone: '250788000000',
      telecomProvider: 'mtn',
    });
    expect(out).toEqual({ refid: 'R1', paymentUrl: undefined });
  });

  it('card sends no phone and returns the checkout url', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R2', paymentUrl: 'https://pay/x' } });
    const out = await startGalleryRestore('a', { card: true });
    expect(post.mock.calls[0][1]).toEqual({ paymentMethod: 'CARD' });
    expect(out.paymentUrl).toBe('https://pay/x');
  });

  it('keeps the whole answer on a refusal so AMBIGUOUS is never offered as a retry', async () => {
    post.mockResolvedValue({ action: 0, code: 'AMBIGUOUS', message: 'unsure' });
    await expect(startGalleryRestore('a', { card: true })).rejects.toMatchObject({ body: { code: 'AMBIGUOUS' } });
  });
});

describe('the owner of an archived album (ALB-03)', () => {
  it('is told to restore it in the app when payments are on, on the website otherwise', () => {
    expect(ownerArchivedMessage(null, true)).not.toContain('website');
    expect(ownerArchivedMessage(null)).toContain('website');
  });
  it('sees one card, with the in-app Restore button', () => {
    const src = readFileSync(path.join(process.cwd(), 'src/app/(app)/album/[id].tsx'), 'utf8');
    expect(src).toContain('<GalleryRestoreSheet');
    expect(src).toContain('locked && !(isPhotographer && data?.locked && !data.isContent)');
  });
});

describe('startGalleryRestore routing (MNY-23)', () => {
  beforeEach(() => post.mockReset());
  it('forwards the chosen country and the return link on a card', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R3', paymentUrl: 'https://pay/y' } });
    await startGalleryRestore('a', { card: true, country: 'UG', redirectUrl: 'connekt://payment-callback' });
    expect(post.mock.calls[0][1]).toEqual({ paymentMethod: 'CARD', country: 'UG', redirectUrl: 'connekt://payment-callback' });
  });
  it('forwards only the country on mobile money', async () => {
    post.mockResolvedValue({ action: 1, data: { refid: 'R4' } });
    await startGalleryRestore('a', { card: false, phone: '256700000000', telecomProvider: 'MTN', country: 'UG' });
    expect(post.mock.calls[0][1]).toEqual({ paymentMethod: 'MOBILE_MONEY', phone: '256700000000', telecomProvider: 'MTN', country: 'UG' });
  });
});

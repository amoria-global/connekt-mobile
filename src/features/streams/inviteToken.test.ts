import { api } from '@/api/client';
import { hlsFromWhep, validateStreamToken } from './api';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));
const post = api.post as jest.Mock;

/**
 * A correct invite code never let anyone in: the backend answers a free event's token check with the WebRTC address only
 * (whepUrl) and never an HLS address, and the screen only accepted an HLS address. A valid code ended on "the stream is
 * starting. Please try again in a moment", every time.
 */
const WHEP = 'https://customer-abc.cloudflarestream.com/live-input-1/webRTC/play';

describe('hlsFromWhep', () => {
  it('turns the WebRTC address into the HLS one the player uses', () => {
    expect(hlsFromWhep(WHEP)).toBe('https://customer-abc.cloudflarestream.com/live-input-1/manifest/video.m3u8');
  });

  it('gives nothing for an address it does not recognise', () => {
    for (const v of [undefined, null, '', 'https://example.com/other']) expect(hlsFromWhep(v as string)).toBeUndefined();
  });
});

describe('validateStreamToken', () => {
  beforeEach(() => post.mockReset());

  it('hands back a playable address for a free event, from the WebRTC address the server sends', async () => {
    post.mockResolvedValue({ action: 1, data: { valid: true, whepUrl: WHEP, requiresPayment: false } });
    const r = await validateStreamToken('e1', 'ABCD1234');
    expect(r).toMatchObject({ valid: true, requiresPayment: false });
    expect(r.hlsManifestUrl).toBe('https://customer-abc.cloudflarestream.com/live-input-1/manifest/video.m3u8');
  });

  it('is still valid with no address yet, when the stream has not started', async () => {
    post.mockResolvedValue({ action: 1, data: { valid: true, whepUrl: null, requiresPayment: false } });
    const r = await validateStreamToken('e1', 'ABCD1234');
    expect(r.valid).toBe(true);
    expect(r.hlsManifestUrl).toBeUndefined();
  });

  it('keeps an HLS address the server does send, and the payment flag for a paid event', async () => {
    post.mockResolvedValue({ action: 1, data: { valid: true, hlsManifestUrl: 'https://x/m.m3u8', whepUrl: WHEP, requiresPayment: true } });
    const r = await validateStreamToken('e1', 'ABCD1234');
    expect(r.hlsManifestUrl).toBe('https://x/m.m3u8');
    expect(r.requiresPayment).toBe(true);
  });
});

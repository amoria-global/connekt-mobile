import { api } from '@/api/client';
import { buildBrandedQr, helpers } from './brandedQr';
import { forgetLooks, lookOf, PLAIN, printedCodeUrl, readLook } from './look';

jest.mock('@/api/client', () => ({ api: { get: jest.fn() } }));
jest.mock('@/config/env', () => ({ env: { apiBaseUrl: 'https://b/api/remote' } }));
const get = api.get as jest.Mock;

describe('the look of a code', () => {
  it('takes a good one, and ours for everything that is not one', () => {
    expect(readLook({ custom: true, forAll: true, logo: 'data:image/png;base64,AAAA', colour: PLAIN.colour, shape: 'DOTS', caption: ' Us ' })).toEqual({ custom: true, forAll: true, logo: 'data:image/png;base64,AAAA', colour: PLAIN.colour, shape: 'DOTS', caption: 'Us' });
    expect(readLook({ logo: 'https://other/x.png', colour: 'red', shape: 'STAR' })).toEqual(PLAIN);
  });
  it('is asked for once, and a server that does not answer means ours', async () => {
    forgetLooks();
    get.mockResolvedValueOnce({ action: 1, data: { custom: true, shape: 'SOFT' } });
    expect((await lookOf('e1')).shape).toBe('SOFT');
    await lookOf('e1');
    expect(get).toHaveBeenCalledTimes(1);
    get.mockRejectedValueOnce(new Error('offline'));
    expect(await lookOf('e2')).toEqual(PLAIN);
  });
  it('is printed by the server for the event page and the wish page only', () => {
    expect(printedCodeUrl('e1', 'https://connekyt.com/user/events/view-event?id=e1&src=qr')).toBe('https://b/api/remote/public/events/e1/qr-design/code?page=event&w=1200');
    expect(printedCodeUrl('e1', 'https://connekyt.com/wish/e1?from=Grace%20U')).toBe('https://b/api/remote/public/events/e1/qr-design/code?page=wish&w=1200&from=Grace%20U');
    expect(printedCodeUrl('e1', 'https://connekyt.com/watch/abc')).toBeNull();
  });
  it('keeps every dark module in every shape, only drawn another way', () => {
    const link = 'https://connekyt.com/wish/e1';
    const plain = buildBrandedQr(link);
    for (const shape of ['SOFT', 'DOTS'] as const) {
      const q = buildBrandedQr(link, 2, shape);
      expect(q.dark).toEqual(plain.dark);
      // The three corner marks (33 dark modules) and the helper squares (17) are drawn whole, each as three rings.
      const from = q.badge.x - 2, to = from + q.badge.side - 1;
      const whole = helpers(q.n).filter((at) => at.some((v) => v + 2 < from || v - 2 > to)).length;
      expect(whole).toBeGreaterThan(0);
      expect(q.path.match(/M/g)!.length - 9 - 3 * whole).toBe(plain.dark.filter(Boolean).length - 3 * 33 - 17 * whole);
    }
  });
});

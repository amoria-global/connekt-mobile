import { api } from './client';

/**
 * A 502, 503 or 504 from nginx or a load balancer answers with an HTML page. The person must never see its markup:
 * the error carries a plain sentence for the status instead.
 */
jest.mock('@/services/storage', () => ({
  storage: { get: jest.fn().mockResolvedValue(null), set: jest.fn(), remove: jest.fn() },
  StorageKeys: {},
}));

const html = '<html><head><title>504 Gateway Time-out</title></head><body><center><h1>504</h1></center></body></html>';

function respond(status: number, body: string, type = 'text/html') {
  (global as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({
    ok: false,
    status,
    headers: { get: () => type },
    text: async () => body,
    json: async () => JSON.parse(body),
  });
}

describe('gateway HTML error pages', () => {
  it.each([
    [502, /temporarily unreachable/],
    [503, /temporarily unavailable/],
    [504, /timed out/],
    [500, /Something went wrong/],
  ])('status %i becomes a plain sentence', async (status, sentence) => {
    respond(status, html);
    const err = (await api.get('/public/events').catch((e: unknown) => e)) as { status: number; message: string };
    expect(err.status).toBe(status);
    expect(err.message).toMatch(sentence);
    expect(err.message).not.toMatch(/<|html/i);
  });

  it('a plain-text error still passes through', async () => {
    respond(500, 'Upstream hiccup', 'text/plain');
    const err = (await api.get('/public/events').catch((e: unknown) => e)) as { status: number; message: string };
    expect(err.message).toBe('Upstream hiccup');
  });
});

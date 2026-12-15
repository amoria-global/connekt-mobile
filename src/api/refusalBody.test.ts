import { api } from './client';

/**
 * A booking sheet refused with a taken date got HTTP 409 and `{ error: 'DATE_UNAVAILABLE', reason }` with no
 * `message` key. The client dropped the whole body and the person saw "Request failed". The body is kept and the
 * reason becomes the message.
 */
jest.mock('@/services/storage', () => ({
  storage: { get: jest.fn().mockResolvedValue(null), set: jest.fn(), remove: jest.fn() },
  StorageKeys: {},
}));

function respondJson(status: number, payload: unknown) {
  const text = JSON.stringify(payload);
  (global as { fetch: unknown }).fetch = jest.fn().mockResolvedValue({
    ok: false,
    status,
    headers: { get: () => 'application/json' },
    text: async () => text,
    json: async () => payload,
  });
}

describe('a refusal with a reason but no message', () => {
  it('keeps the body and uses the reason as the message', async () => {
    respondJson(409, { action: 0, error: 'DATE_UNAVAILABLE', reason: 'That date is already booked.' });
    const err = (await api.post('/events/book', {}).catch((e: unknown) => e)) as {
      status: number;
      message: string;
      body?: { error?: string };
    };
    expect(err.status).toBe(409);
    expect(err.message).toBe('That date is already booked.');
    expect(err.body?.error).toBe('DATE_UNAVAILABLE');
  });

  it('still says "Request failed" when there is no reason', async () => {
    respondJson(409, { action: 0, error: 'SOMETHING' });
    const err = (await api.post('/events/book', {}).catch((e: unknown) => e)) as { message: string; body?: unknown };
    expect(err.message).toBe('Request failed');
    expect(err.body).toBeDefined();
  });
});

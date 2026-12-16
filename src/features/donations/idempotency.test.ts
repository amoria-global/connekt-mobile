import { api } from '@/api/client';
import { createPublicDonation, donate, newIdempotencyKey } from './api';

jest.mock('@/api/client', () => ({ api: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@/features/reference/api', () => ({ currencyIdFor: jest.fn(async () => '11111111-1111-1111-1111-111111111111') }));

const post = api.post as jest.Mock;

beforeEach(() => {
  post.mockReset().mockResolvedValue({ action: 1, data: { id: 'd-1', amount: 10, status: 'PENDING' } });
});

describe('donation create idempotency (MNY-24)', () => {
  it('a public donation sends an Idempotency-Key and no session', async () => {
    await createPublicDonation({ amount: 10, currencyCode: 'RWF' });
    const opts = post.mock.calls[0][2];
    expect(opts.skipAuth).toBe(true);
    expect(opts.headers['Idempotency-Key']).toMatch(/\S{8,}/);
  });

  it('a signed-in donation sends one too, and a supplied key is used as given', async () => {
    await donate({ amount: 10, currencyCode: 'RWF', idempotencyKey: 'k-9' });
    expect(post.mock.calls[0][2].headers['Idempotency-Key']).toBe('k-9');
  });

  it('separate submits get different keys', () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});

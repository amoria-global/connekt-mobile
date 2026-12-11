const mockPost = jest.fn();
jest.mock('@/api/client', () => ({ api: { post: (...a: unknown[]) => mockPost(...a) } }));
jest.mock('@/utils/upload', () => ({ appendFile: jest.fn(async () => undefined) }));
jest.mock('@/services/storage', () => ({ storage: { get: jest.fn(), set: jest.fn(), remove: jest.fn() } }));
jest.mock('@/features/auth/twoFactor', () => ({ codeErrorFrom: jest.fn(), localDeadline: jest.fn() }));
jest.mock('@/config/env', () => ({ env: { apiBaseUrl: 'https://b.test/api/remote' } }));

import { faceSearch } from './api';

const selfie = { uri: 'file:///me.jpg', name: 'me.jpg', type: 'image/jpeg' };

describe('Find Photos on one event', () => {
  beforeEach(() => { mockPost.mockReset(); mockPost.mockResolvedValue({ action: 1, data: [] }); });
  const url = () => String(mockPost.mock.calls[0][0]);

  it('asks the server to search that event only', async () => {
    await faceSearch(selfie, undefined, undefined, 'evt-1');
    expect(url()).toBe('/public/face-search?eventId=evt-1');
  });

  it('searches everything as before when no event is given', async () => {
    await faceSearch(selfie);
    expect(url()).toBe('/public/face-search');
  });

  it('lets an invite code decide, so the two never disagree', async () => {
    await faceSearch(selfie, 'ABC123', undefined, 'evt-1');
    expect(url()).toBe('/public/face-search');
  });

  it('keeps the buyer details next to the event', async () => {
    await faceSearch(selfie, undefined, { buyerId: 'b1', refid: 'r1' }, 'evt-1');
    expect(url()).toBe('/public/face-search?buyerId=b1&refid=r1&eventId=evt-1');
  });
});

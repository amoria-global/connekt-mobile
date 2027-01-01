/** What ends up in the photos of the phone is the full photo, and only when it truly arrived. */
const mockDownload = jest.fn(), mockCreate = jest.fn(async () => ({})), mockShare = jest.fn(async () => {}), mockAsk = jest.fn(async () => ({ status: 'granted' }));
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'cache/', downloadAsync: (...a: unknown[]) => mockDownload(...a), deleteAsync: async () => {} }));
jest.mock('expo-media-library', () => ({ requestPermissionsAsync: () => mockAsk(), Asset: { create: (...a: unknown[]) => (mockCreate as jest.Mock)(...a) } }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: (...a: unknown[]) => (mockShare as jest.Mock)(...a) }));
jest.mock('@/config/env', () => ({ env: { apiBaseUrl: 'https://backend.test/api/remote' } }));
jest.mock('@/services/storage', () => ({ StorageKeys: { authToken: 't' }, storage: { get: async () => 'KEY' } }));

import { photoFile, saveOriginals } from './saveOriginals';

const full = 'https://backend.test/uploads/gallery/images/a%20b.png', small = 'https://backend.test/uploads/gallery/thumbs/a%20b.jpg';
beforeEach(() => { jest.clearAllMocks(); mockAsk.mockResolvedValue({ status: 'granted' }); mockDownload.mockImplementation(async (_u: string, to: string) => ({ uri: to, status: 200 })); });

it('stores the original, with the login the server asks for', async () => {
  const r = await saveOriginals([{ photo: { id: '1', url: small, fullUrl: full }, n: 3 }], 'Ama & Kofi');
  expect(r).toEqual({ saved: 1, failed: [], closed: false });
  expect(mockDownload).toHaveBeenCalledWith(full, 'cache/Ama_Kofi_3.png', { headers: { Authorization: 'Bearer KEY' } });
  expect(mockCreate).toHaveBeenCalledWith('cache/Ama_Kofi_3.png');
});
it('never sends the login to another server', async () => {
  await saveOriginals([{ photo: { id: '1', fullUrl: 'https://else.test/uploads/gallery/images/a.jpg' }, n: 1 }], 'A');
  expect(mockDownload.mock.calls[0][2]).toBeUndefined();
});
it('a refused photo is told as failed and is not stored', async () => {
  mockDownload.mockResolvedValueOnce({ uri: 'x', status: 403 });
  const a = { id: '1', url: small, fullUrl: full }, b = { id: '2', url: small, fullUrl: full }, r = await saveOriginals([{ photo: a, n: 1 }, { photo: b, n: 2 }], 'A');
  expect(r.saved).toBe(1); expect(r.failed).toEqual([a]); expect(mockCreate).toHaveBeenCalledTimes(1);
});
it('without the photos of the phone one picture goes to the share sheet, many do not', async () => {
  mockAsk.mockResolvedValue({ status: 'denied' });
  const p = { id: '1', fullUrl: full };
  expect((await saveOriginals([{ photo: p, n: 1 }], 'A')).saved).toBe(1); expect(mockShare).toHaveBeenCalledTimes(1);
  expect(await saveOriginals([{ photo: p, n: 1 }, { photo: p, n: 2 }], 'A')).toEqual({ saved: 0, failed: [p, p], closed: true });
});
it('stops when asked', async () => {
  let at = 0;
  const r = await saveOriginals([1, 2, 3].map((n) => ({ photo: { id: String(n), fullUrl: full }, n })), 'A', (i) => { at = i; }, () => at >= 1);
  expect(r.saved).toBe(1);
});
it('names files after the album', () => { expect(photoFile('', 1, 'x')).toBe('Connekyt_1.jpg'); expect(photoFile('Été à Kigali', 2, 'https://x/y.JPEG?z=1')).toBe('Été_à_Kigali_2.jpeg'); });

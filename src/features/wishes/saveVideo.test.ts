import { saveVideo, videoFile } from './saveVideo';

const mockGet = jest.fn(), mockMove = jest.fn(async () => undefined), mockDelete = jest.fn(async () => undefined), mockAsk = jest.fn(), mockKeep = jest.fn(async () => undefined), mockShare = jest.fn(async () => undefined);
jest.mock('@/config/env', () => ({ env: { apiBaseUrl: 'https://b/api/remote' } }));
jest.mock('@/services/storage', () => ({ storage: { get: async () => 'tok' }, StorageKeys: { authToken: 'a' } }));
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///c/', downloadAsync: (...a: unknown[]) => mockGet(...a), moveAsync: (...a: unknown[]) => mockMove(...(a as [])), deleteAsync: (...a: unknown[]) => mockDelete(...(a as [])) }));
jest.mock('expo-media-library', () => ({ requestPermissionsAsync: () => mockAsk(), Asset: { create: (...a: unknown[]) => mockKeep(...(a as [])) } }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: async () => true, shareAsync: (...a: unknown[]) => mockShare(...(a as [])) }));

const wish = { id: 'abcdef99', authorName: 'Grâce Uwase' };
beforeEach(() => { jest.clearAllMocks(); mockAsk.mockResolvedValue({ status: 'granted' }); mockGet.mockImplementation(async (_u: string, uri: string) => ({ status: 200, uri, headers: { 'Content-Type': 'video/mp4' } })); });

it('keeps the video in the photos, named after its sender', async () => {
  await expect(saveVideo('e1', wish)).resolves.toBe('photos');
  expect(mockGet).toHaveBeenCalledWith('https://b/api/remote/photographer/events/e1/videos/abcdef99/download', 'file:///c/grace-uwase-abcdef.mp4', { headers: { Authorization: 'Bearer tok' } });
  expect(mockKeep).toHaveBeenCalledWith('file:///c/grace-uwase-abcdef.mp4');
});
it('opens the share sheet when the photos are closed to the app', async () => {
  mockAsk.mockResolvedValue({ status: 'denied' });
  await expect(saveVideo('e1', wish)).resolves.toBe('shared');
  expect(mockKeep).not.toHaveBeenCalled();
});
it('gives a file its real ending, and never keeps an error as a video', async () => {
  mockGet.mockImplementationOnce(async (_u: string, uri: string) => ({ status: 200, uri, headers: { 'content-type': 'video/webm' } }));
  await saveVideo('e1', wish);
  expect(mockMove).toHaveBeenCalledWith({ from: 'file:///c/grace-uwase-abcdef.mp4', to: 'file:///c/grace-uwase-abcdef.webm' });
  mockGet.mockImplementationOnce(async (_u: string, uri: string) => ({ status: 403, uri, headers: {} })); mockKeep.mockClear();
  await expect(saveVideo('e1', wish)).rejects.toThrow('could not be downloaded');
  expect(mockKeep).not.toHaveBeenCalled();
  expect(videoFile('  ', 'x')).toBe('video-x.mp4');
});

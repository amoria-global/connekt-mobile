import { anyRendering, fileName, loadClips, mapClips, shareClip, shuffleClips, sizeLabel, startClip } from './clips';

const mockGet = jest.fn();
const mockPost = jest.fn();
jest.mock('@/api/client', () => ({ api: { get: (...a: unknown[]) => mockGet(...a), post: (...a: unknown[]) => mockPost(...a) } }));
jest.mock('@/config/env', () => ({ env: { apiBaseUrl: 'https://api.test/api/remote' } }));
jest.mock('@/services/storage', () => ({ storage: { get: jest.fn(async () => 't') }, StorageKeys: { authToken: 'token' } }));

const mockDownload = jest.fn();
const mockShareAsync = jest.fn();
const mockSharingAvailable = jest.fn();
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///cache/', downloadAsync: (...a: unknown[]) => mockDownload(...a) }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: () => mockSharingAvailable(), shareAsync: (...a: unknown[]) => mockShareAsync(...a) }));

beforeEach(() => { mockGet.mockReset(); mockPost.mockReset(); mockDownload.mockReset(); mockShareAsync.mockReset(); mockSharingAvailable.mockReset(); });

describe('wish clips on the wire', () => {
  it('maps the status into two clips with both formats', () => {
    const s = mapClips({ available: true, cardWishes: 9, clipSeconds: 90, clips: [{ clip: 1, created: true, cardsShown: 9, formats: { landscape: { status: 'READY', bytes: 7_000_000 }, portrait: { status: 'RENDERING' } } }] });
    expect(s.clips.map((c) => c.clip)).toEqual([1, 2]);
    expect(s.clips[0].formats.landscape).toMatchObject({ status: 'READY', bytes: 7_000_000 });
    expect(s.clips[1].formats.portrait.status).toBe('NONE');
    expect(anyRendering(s)).toBe(true);
  });
  it('an empty answer is no clips and available', () => {
    const s = mapClips(undefined);
    expect(s).toMatchObject({ available: true, cardWishes: 0, clipSeconds: 90 });
    expect(anyRendering(s)).toBe(false);
  });
  it('loads, starts and shuffles on the host routes', async () => {
    mockGet.mockResolvedValue({ action: 1, data: {} });
    mockPost.mockResolvedValue({ action: 1, data: {} });
    await loadClips('e 1');
    expect(mockGet.mock.calls[0][0]).toBe('/photographer/events/e%201/wish-clips');
    await startClip('e1', 2, 'portrait');
    expect(mockPost.mock.calls[0][0]).toBe('/photographer/events/e1/wish-clips/2/portrait');
    await shuffleClips('e1');
    expect(mockPost.mock.calls[1][0]).toBe('/photographer/events/e1/wish-clips/shuffle');
  });
  it('action 0 is a failure with the server message', async () => {
    mockPost.mockResolvedValue({ action: 0, message: 'Approve a card wish first.' });
    await expect(startClip('e1', 1, 'landscape')).rejects.toThrow('Approve a card wish first.');
    mockGet.mockResolvedValue(undefined);
    await expect(loadClips('e1')).rejects.toThrow('Could not load the wish clips.');
  });
  it('names the saved file after the event', () => {
    expect(fileName("Ben & Raya's Wedding!", 2, 'portrait')).toBe('ben-raya-s-wedding-wish-clip-2-portrait.mp4');
    expect(fileName('???', 1, 'landscape')).toBe('event-wish-clip-1-landscape.mp4');
  });
  it('labels sizes', () => {
    expect(sizeLabel(7_340_032)).toBe('7.0 MB');
    expect(sizeLabel(0)).toBe('');
  });

  it('shares a clip: downloads it with the sign-in header, then opens the share sheet with the video', async () => {
    mockDownload.mockResolvedValue({ status: 200, uri: 'file:///cache/ben-wish-clip-1-landscape.mp4' });
    mockSharingAvailable.mockResolvedValue(true);
    await expect(shareClip('e1', 'Ben', 1, 'landscape')).resolves.toBe('shared');
    expect(mockDownload.mock.calls[0][0]).toBe('https://api.test/api/remote/photographer/events/e1/wish-clips/1/landscape/download');
    expect(mockDownload.mock.calls[0][2]).toEqual({ headers: { Authorization: 'Bearer t' } });
    expect(mockShareAsync).toHaveBeenCalledWith('file:///cache/ben-wish-clip-1-landscape.mp4', expect.objectContaining({ mimeType: 'video/mp4' }));
  });
  it('does not open the share sheet when the download fails or the phone cannot share', async () => {
    mockDownload.mockResolvedValue({ status: 404, uri: 'x' });
    await expect(shareClip('e1', 'Ben', 1, 'portrait')).rejects.toThrow('Could not download this clip');
    expect(mockShareAsync).not.toHaveBeenCalled();
    mockDownload.mockResolvedValue({ status: 200, uri: 'file:///cache/a.mp4' });
    mockSharingAvailable.mockResolvedValue(false);
    await expect(shareClip('e1', 'Ben', 1, 'portrait')).resolves.toBe('unavailable');
    expect(mockShareAsync).not.toHaveBeenCalled();
  });
});

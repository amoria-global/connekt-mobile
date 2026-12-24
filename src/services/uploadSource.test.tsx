import fs from 'node:fs';
import path from 'node:path';
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { UploadSourceHost, optionsFor } from '@/components/ui/UploadSourceHost';
import { Alert } from '@/components/ui/dialog';
import { pickPhoto, pickPhotos } from './imagePicker';
import { readImageHeader } from './imageHeader';

jest.mock('@/i18n/sharedStrings', () => ({ useSharedT: () => ({ tr: (s: string) => s }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
const mockCopy = jest.fn();
jest.mock('expo-image-picker', () => ({
  CameraType: { front: 'front', back: 'back' },
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///shot.jpg', width: 4000, height: 3000 }] })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: false, assets: [{ uri: 'file:///lib.jpg', width: 4000, height: 3000 }] })),
}));
jest.mock('expo-file-system', () => {
  class MockFile {
    static pickFileAsync = jest.fn();
    uri: string; name: string; type = ''; size = 1000; bytes: number[] = [];
    constructor(dir: { uri: string }, name: string) { this.uri = `${dir.uri}/${name}`; this.name = name; }
    // As on Android: the address is an id, and only the copy carries the real name.
    async copy(to: { uri: string; files: MockFile[] }) { mockCopy(this.uri, to.uri); const c = new MockFile(to, encodeURIComponent((this as unknown as { real: string }).real)); c.size = this.size; c.bytes = this.bytes; to.files.push(c); }
    open() { return { readBytes: () => Uint8Array.from(this.bytes), close: () => undefined }; }
  }
  class Directory { uri: string; name: string; files: MockFile[] = []; constructor(base: string | { uri: string }, name: string) { this.uri = `${typeof base === 'string' ? base : base.uri}/${name}`; this.name = name; } create() {} list() { return this.files; } }
  return { File: MockFile, Directory, Paths: { cache: 'file:///cache' } };
});

let host: ReactTestRenderer;
const showHost = async () => { await act(async () => { host = create(<UploadSourceHost />); }); };
const shows = (text: string) => host.root.findAll((n) => typeof n.type === 'string' && n.props.children === text).length > 0;
/** Starts something that asks, and waits for the sheet. */
const ask = async <T,>(start: () => Promise<T>) => { let p!: Promise<T>; await act(async () => { p = start(); }); return { answer: p }; };
const press = async (label: string) => {
  const row = host.root.findAll((n) => typeof n.props.onPress === 'function' && n.props.accessibilityRole === 'button' && n.findAll((x) => x.props.children === label).length > 0)[0];
  await act(async () => { row.props.onPress(); });
};

const be = (n: number) => [n >> 8, n & 255];
const jpeg = (w: number, h: number) => [0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc2, 0, 17, 8, ...be(h), ...be(w), 3, 0, 0, 0, 0, 0, 0, 0, 0];
const png = (w: number, h: number) => [0x89, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, ...be(w), 0, 0, ...be(h), 8];
const heic = [0, 0, 0, 24, ...[...'ftypheic'].map((c) => c.charCodeAt(0)), 0, 0, 0, 0];

const drive = (name: string, bytes: number[], size = 1000) =>
  Object.assign(new (File as unknown as new (d: { uri: string }, n: string) => File & { bytes: number[] })({ uri: 'content://drive' }, 'document%3A17'), { real: name, bytes, size });
const pickReturns = (result: unknown) => (File.pickFileAsync as jest.Mock).mockResolvedValueOnce({ canceled: false, result });

const setOS = (os: string) => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
const realOS = Platform.OS;
beforeEach(() => { jest.clearAllMocks(); setOS('android'); jest.spyOn(Alert, 'alert').mockImplementation(() => undefined); });
afterEach(async () => { await act(async () => host?.unmount()); });
afterAll(() => setOS(realOS));

describe('an upload button asks where from', () => {
  it('offers the camera, the gallery and files, and opens nothing before the answer', async () => {
    await showHost();
    const { answer: picking } = await ask(() => pickPhoto());
    expect(shows('Take a photo')).toBe(true);
    expect(shows('Photo gallery')).toBe(true);
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    pickReturns(drive('Me at work.JPG', jpeg(3000, 2000)));
    await press('Files and cloud storage');
    await expect(picking).resolves.toMatchObject({ name: 'Me at work.jpg', type: 'image/jpeg' });
    // The address belongs to the cloud drive's app, so what is uploaded is our own copy.
    expect(mockCopy).toHaveBeenCalledWith('content://drive/document%3A17', expect.stringMatching(/^file:\/\/\/cache\/picked-files\/\d+-0$/));
    expect(shows('Photo gallery')).toBe(false);
  });

  it('cancel picks nothing', async () => {
    await showHost();
    const { answer: picking } = await ask(() => pickPhoto());
    await press('Cancel');
    await expect(picking).resolves.toBeNull();
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('the camera takes one album photo at full quality', async () => {
    await showHost();
    const { answer: picking } = await ask(() => pickPhotos(40, { policy: 'delivery' }));
    await press('Take a photo');
    await expect(picking).resolves.toHaveLength(1);
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledWith(expect.objectContaining({ quality: 0.9, cameraType: 'back' }));
  });

  it('keeps the good files, and says why each of the others was left out', async () => {
    await showHost();
    const { answer: picking } = await ask(() => pickPhotos(40, { policy: 'delivery' }));
    pickReturns([drive('good.png', png(3000, 2000)), drive('small.jpg', jpeg(640, 480)), drive('iphone.jpg', heic), drive('notes.jpg', [1, 2, 3]), drive('huge.jpg', jpeg(9000, 6000), 30 * 1024 * 1024)]);
    await press('Files and cloud storage');
    await expect(picking).resolves.toEqual([expect.objectContaining({ name: 'good.png', type: 'image/png' })]);
    const said = (Alert.alert as jest.Mock).mock.calls[0][1] as string;
    expect(said).toMatch(/small\.jpg: Resolution too low \(640x480\)/);
    expect(said).toMatch(/iphone\.jpg: HEIC/);
    expect(said).toMatch(/notes\.jpg: Only JPEG or PNG/);
    expect(said).toMatch(/One file: Larger than 20 MB/);
  });

  it('goes to the gallery when nothing can ask', async () => {
    await expect(pickPhoto()).resolves.toMatchObject({ uri: 'file:///lib.jpg' });
  });

  it('leaves the camera out where it has its own button, and records for a video', () => {
    expect(optionsFor({ kind: 'photo', camera: false }).map((o) => o.source)).toEqual(['library', 'files']);
    expect(optionsFor({ kind: 'video', camera: true })[0].title).toBe('Record a video');
  });
});

describe('what a picture file is', () => {
  it('reads kind and size from the first bytes', () => {
    expect(readImageHeader(Uint8Array.from(jpeg(6000, 4000)))).toEqual({ kind: 'jpg', width: 6000, height: 4000 });
    expect(readImageHeader(Uint8Array.from(png(1920, 1080)))).toEqual({ kind: 'png', width: 1920, height: 1080 });
    expect(readImageHeader(Uint8Array.from([0xff, 0xd8, 0xff])).kind).toBe('jpg');
    expect(readImageHeader(new Uint8Array())).toEqual({ kind: null, width: 0, height: 0 });
  });
});

it('no screen opens the gallery directly for an upload', () => {
  const root = path.join(__dirname, '..');
  // The identity selfie's gallery fallback stays as it is; package/new has separate buttons for photos, camera and files.
  const allowed = new Set(['services/imagePicker.ts', 'features/streams/pickShortVideo.ts', 'features/kyc/LiveSelfieVerification.tsx', 'app/(app)/package/new.tsx']);
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /(?<!\.test)\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
  const direct = walk(root).filter((f) => /pickFromLibrary|launchImageLibraryAsync/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(root, f).split(path.sep).join('/'));
  expect(direct.filter((f) => !allowed.has(f))).toEqual([]);
});

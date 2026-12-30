import { ClipWriter, givenScript, giveScript, openStudio, readMessage, useStudioRequest } from './studio';

const mockWrite = jest.fn(async (..._a: unknown[]) => undefined);
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///cache/', EncodingType: { Base64: 'base64' }, writeAsStringAsync: (...a: unknown[]) => mockWrite(...a), deleteAsync: jest.fn(async () => undefined) }));

/** The studio is a page of the website in a window of the app: what goes in, what comes back, and that half a video never counts as one. */
describe('what the page is told', () => {
  it('cannot break out of the script, whatever somebody wrote', () => {
    const evil = '</script><script>alert(1)</script>' + String.fromCharCode(0x2028) + '"; bad()';
    for (const text of [givenScript({ words: evil, name: 'Aline' }, 90, 'fr'), giveScript({ words: evil }, 90, 'fr')]) {
      expect(text).not.toContain('<');
      expect(text).not.toContain(String.fromCharCode(0x2028));
    }
    const w: { __studio?: Record<string, unknown> } = {};
    new Function('window', givenScript({ words: evil, name: 'Aline', photo: null }, 90, 'fr'))(w);
    expect(w.__studio).toEqual({ lang: 'fr', max: 90, name: 'Aline', words: evil });
  });
});

describe('what comes back', () => {
  it('reads only the messages of the studio', () => {
    expect(readMessage('{"t":"here"}')).toEqual({ t: 'here' });
    expect(readMessage('{"t":"piece","i":0,"data":"AAAA"}')).toEqual({ t: 'piece', i: 0, data: 'AAAA' });
    for (const bad of ['nonsense', 'null', '{"t":"steal"}', '{"t":"piece","i":-1,"data":"AA"}', '{"t":"piece","i":0,"data":"<svg>"}']) expect(readMessage(bad)).toBeNull();
  });

  it('writes the pieces in order into one file', async () => {
    mockWrite.mockClear();
    const w = new ClipWriter(() => 7);
    await w.start({ type: 'video/mp4', size: 800, all: 2 });
    await w.piece(0, 'AAAA');
    expect(() => w.end()).toThrow();
    await w.piece(1, 'BBBB');
    expect(w.end()).toEqual({ uri: 'file:///cache/connekyt-wish-7.mp4', name: 'connekyt-wish-7.mp4', mimeType: 'video/mp4' });
    expect(mockWrite.mock.calls).toEqual([
      ['file:///cache/connekyt-wish-7.mp4', 'AAAA', { encoding: 'base64' }],
      ['file:///cache/connekyt-wish-7.mp4', 'BBBB', { encoding: 'base64', append: true }],
    ]);
  });

  it('refuses a piece out of order and a file that is no clip of ours', async () => {
    const w = new ClipWriter();
    await expect(w.piece(0, 'AA')).rejects.toThrow();
    await expect(w.start({ all: 0 })).rejects.toThrow();
    await expect(w.start({ all: 3, size: 900 * 1024 * 1024 })).rejects.toThrow();
    await w.start({ type: 'video/webm', all: 3, size: 10 });
    await expect(w.piece(2, 'AA')).rejects.toThrow();
  });
});

describe('opening it', () => {
  it('uses the normal camera when nothing can draw the studio, and answers once', async () => {
    await expect(openStudio({}, 90)).resolves.toBe('camera');
    useStudioRequest.setState({ hosts: 1 });
    const first = openStudio({ title: 'Wedding' }, 90);
    const second = openStudio({}, 60);
    await expect(first).resolves.toBeNull();
    useStudioRequest.getState().request!.answer({ uri: 'file:///a.mp4', name: 'a.mp4', mimeType: 'video/mp4' });
    await expect(second).resolves.toMatchObject({ uri: 'file:///a.mp4' });
    expect(useStudioRequest.getState().request).toBeNull();
    useStudioRequest.setState({ hosts: 0 });
  });
});

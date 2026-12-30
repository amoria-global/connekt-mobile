import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import '@/test/autoUnmount';
import { StudioHost } from './StudioHost';
import { openStudio, STUDIO_URL, useStudioRequest, type StudioAnswer } from './studio';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The studio in its window, played the way the live page talks: here, start, close, piece 0, piece 1, end (recorded on connekyt.com on 2026-12-30). */
const mockInject = jest.fn();
let mockProps: { onMessage: (e: unknown) => void; source: { uri: string }; onError: () => void };
jest.mock('react-native-webview', () => {
  const R = require('react');
  return { WebView: R.forwardRef((p: typeof mockProps, ref: unknown) => { mockProps = p; R.useImperativeHandle(ref, () => ({ injectJavaScript: mockInject })); return null; }) };
});
jest.mock('expo-camera', () => ({ Camera: { requestCameraPermissionsAsync: jest.fn(async () => ({})), requestMicrophonePermissionsAsync: jest.fn(async () => ({})) } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
const mockFiles: string[] = [];
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///c/', EncodingType: { Base64: 'base64' }, deleteAsync: jest.fn(async () => undefined), writeAsStringAsync: jest.fn(async (_u: string, d: string) => { await new Promise((r) => setTimeout(r, 5)); mockFiles.push(d); }) }));

const says = (m: object, url = STUDIO_URL) => mockProps.onMessage({ nativeEvent: { url, data: JSON.stringify(m) } });
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 40)); });
const open = async () => {
  let root!: TestRenderer.ReactTestRenderer;
  await act(async () => { root = TestRenderer.create(<StudioHost />); });
  let answer: StudioAnswer | 'none' = 'none';
  await act(async () => { void openStudio({ title: 'Aline & Eric', name: 'Grace' }, 90).then((a) => { answer = a; }); });
  await settle();
  return { root, answer: () => answer };
};
beforeEach(() => { mockFiles.length = 0; mockInject.mockClear(); useStudioRequest.setState({ request: null, hosts: 0 }); });

describe('the studio window', () => {
  it('keeps the video although the page closes itself while it is still coming over', async () => {
    const s = await open();
    expect(mockProps.source.uri).toBe('https://connekyt.com/studio');
    await act(async () => { says({ t: 'here' }); says({ t: 'start', type: 'video/mp4', size: 9, all: 2 }); says({ t: 'close' }); says({ t: 'piece', i: 0, data: 'AAAA' }); });
    await settle();
    expect(s.answer()).toBe('none');
    expect(mockInject).toHaveBeenLastCalledWith('window.__next&&window.__next(0);true;');
    await act(async () => { says({ t: 'piece', i: 1, data: 'BBBB' }); says({ t: 'end' }); });
    await settle();
    expect(s.answer()).toMatchObject({ mimeType: 'video/mp4' });
    expect(mockFiles).toEqual(['AAAA', 'BBBB']);
    expect(useStudioRequest.getState().request).toBeNull();
  });

  it('takes a plain close as "never mind", and listens to nobody but our own page', async () => {
    const s = await open();
    await act(async () => { says({ t: 'close' }, 'https://other.site/studio'); });
    expect(s.answer()).toBe('none');
    await act(async () => { says({ t: 'here' }); says({ t: 'close' }); });
    await settle();
    expect(s.answer()).toBeNull();
  });

  it('offers the normal camera when the page fails', async () => {
    const s = await open();
    await act(async () => { says({ t: 'here' }); says({ t: 'failed' }); });
    const button = s.root.root.findAll((n) => typeof n.props?.onPress === 'function' && n.findAll((x) => x.props?.children === 'Use the normal camera').length > 0)[0];
    await act(async () => button.props.onPress());
    await settle();
    expect(s.answer()).toBe('camera');
  });
});

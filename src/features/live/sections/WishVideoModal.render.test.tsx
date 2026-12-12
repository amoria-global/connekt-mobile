import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Linking, Text } from 'react-native';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let statusCb: ((e: { status: string }) => void) | null = null;
const mockSource = jest.fn();
// the real hook returns the same player for the life of the screen
const mockPlayer = { play: jest.fn(), addListener: (_n: string, cb: (e: { status: string }) => void) => { statusCb = cb; return { remove: jest.fn() }; } };
jest.mock('expo-video', () => ({
  useVideoPlayer: (source: unknown) => {
    mockSource(source);
    return mockPlayer;
  },
  VideoView: () => null,
}));
jest.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => false }));
jest.mock('@/store/auth', () => ({ useAuth: (sel: (s: unknown) => unknown) => sel({ session: { token: 'tok' } }) }));

import { WishVideoModal } from './WishVideoModal';
import type { Wish } from '@/features/wishes/types';

const wish = (videoUrl: string, videoStatus?: Wish['videoStatus']): Wish => ({ id: 'w1', type: 'video', authorName: 'Aline', message: '', videoUrl, videoStatus, visibility: 'public', status: 'approved', mine: false });
const flat = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => String(t.props.children)).join(' ');

describe('WishVideoModal', () => {
  beforeEach(() => { statusCb = null; mockSource.mockClear(); });

  it('plays a public wish video from its bare address and shows a spinner until it is ready', async () => {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<WishVideoModal wish={wish('https://b.test/uploads/wish/videos/e-a.mp4')} onClose={() => undefined} />); });
    expect(mockSource).toHaveBeenCalledWith({ uri: 'https://b.test/uploads/wish/videos/e-a.mp4' });
    expect(r.root.findAll((n) => n.props?.accessibilityLabel === 'Loading the video').length).toBeGreaterThan(0);
    await act(async () => statusCb!({ status: 'readyToPlay' }));
    expect(r.root.findAll((n) => n.props?.accessibilityLabel === 'Loading the video')).toHaveLength(0);
  });

  it('sends the token for a wish still in the login-only chat folder', async () => {
    await act(async () => { TestRenderer.create(<WishVideoModal wish={wish('https://b.test/uploads/chat/attachments/1wish.webm')} onClose={() => undefined} />); });
    expect(mockSource).toHaveBeenCalledWith({ uri: 'https://b.test/uploads/chat/attachments/1wish.webm', headers: { Authorization: 'Bearer tok' } });
  });

  it('says so and offers the browser when the video cannot be played', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<WishVideoModal wish={wish('https://b.test/uploads/wish/videos/e-a.webm')} onClose={() => undefined} />); });
    await act(async () => statusCb!({ status: 'error' }));
    expect(flat(r)).toContain('This video can’t be played in the app.');
    await act(async () => r.root.findAll((n) => n.props?.accessibilityLabel === 'Open the video in your browser' && typeof n.props?.onPress === 'function')[0].props.onPress());
    expect(open).toHaveBeenCalledWith('https://b.test/uploads/wish/videos/e-a.webm');
  });

  it('says the video is still being prepared when it cannot play while Cloudflare converts it', async () => {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<WishVideoModal wish={wish('https://b.test/uploads/wish/videos/e-a.webm', 'PROCESSING')} onClose={() => undefined} />); });
    await act(async () => statusCb!({ status: 'error' }));
    expect(flat(r)).toContain('still being prepared');
  });
});

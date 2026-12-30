import React from 'react';
import { readFileSync } from 'fs';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockSend = jest.fn();
const video = { uri: 'file:///w.mp4', name: 'w.mp4', mimeType: 'video/mp4', durationSeconds: 40 };
jest.mock('@/features/streams/api', () => ({ sendEventVideoWish: (...a: unknown[]) => mockSend(...a) }));
jest.mock('@/features/streams/pickShortVideo', () => ({ pickShortVideo: async () => video }));
jest.mock('@/features/wishes/WishCardFlow', () => ({ WishCardFlow: () => null }));
jest.mock('@/features/wishes/WishSuggestions', () => ({ WishSuggestions: () => null }));
jest.mock('@/features/wishes/useCards', () => ({ useCards: () => ({ designs: [], lines: [] }) }));
jest.mock('@/features/events/guestIdentity', () => ({ accountIdentity: () => ({ name: 'Aline' }), loadGuestIdentity: async () => ({}), saveGuestName: jest.fn() }));
jest.mock('expo-video', () => ({ useVideoPlayer: () => ({}), VideoView: () => null }));
jest.mock('@/components/ui/Sheet', () => ({ Sheet: ({ children, footer }: { children?: React.ReactNode; footer?: React.ReactNode }) => <>{children}{footer}</> }));

import { WishComposerSheet } from './WishComposerSheet';

const texts = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => [t.props.children].flat().join('')).join(' | ');
const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const node = r.root.findAll((n) => typeof n.props?.onPress === 'function' && (n.props.title === label || String(n.props.accessibilityLabel ?? '').startsWith(label)))[0];
  if (!node) throw new Error(`nothing to press: ${label}`);
  await act(async () => { await node.props.onPress(); });
};
const asked = (r: TestRenderer.ReactTestRenderer) => r.root.findAll((n) => n.props?.testID === 'video-consent').length > 0;

describe('a video wish in the live room', () => {
  it('asks for the agreement only after Send wish, keeps the video on Go back, and sends after Agree and send', async () => {
    mockSend.mockReset().mockResolvedValue(undefined);
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<WishComposerSheet eventId="e1" kind="video" onClose={() => undefined} />); });
    await press(r, 'Record or upload a video');
    await press(r, 'Send wish');
    expect(texts(r)).toContain('Choose who can see your wish.');
    expect(asked(r)).toBe(false);
    await press(r, 'Public');
    await press(r, 'Send wish');
    expect(asked(r)).toBe(true);
    expect(mockSend).not.toHaveBeenCalled();
    await press(r, 'Go back');
    expect(asked(r)).toBe(false);
    expect(texts(r)).toContain('0:40');
    await press(r, 'Send wish');
    await press(r, 'Agree and send');
    expect(mockSend).toHaveBeenCalledTimes(1);
    expect(mockSend).toHaveBeenCalledWith('e1', expect.objectContaining({ name: 'Aline', visibility: 'public', consent: true, video }));
  });
});

describe('a video message in the live chat', () => {
  const src = readFileSync('src/app/(public)/events/live-stream.tsx', 'utf8');

  it('opens the camera first and sends only from the agreement, in both the normal and the full screen chat', () => {
    const start = src.slice(src.indexOf('const onSendVideoWish = '), src.indexOf('const sendAgreedVideo = '));
    expect(start).toContain('pickShortVideo(');
    expect(start).not.toContain('sendPublicVideoChat(');
    expect(src.match(/<VideoConsentModal [^>]*onAgree=\{sendAgreedVideo\}/g)).toHaveLength(2);
  });
});

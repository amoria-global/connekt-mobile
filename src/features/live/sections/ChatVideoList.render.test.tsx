import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

/** The host's live chat videos list, rendered over fakes. */
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import type { Wish } from '@/features/wishes/types';
import { ChatVideoList } from './ChatVideoList';
import { ModerationQueue } from './ModerationQueue';

const video = (o: Partial<Wish> = {}): Wish => ({ id: 'a', type: 'video', authorName: 'Uwase', message: '', videoUrl: 'https://x/a.mp4', durationSeconds: 42, visibility: 'public', status: 'approved', mine: false, ...o });
const text = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => [t.props.children].flat(3).join('')).join(' | ');
const press = (r: TestRenderer.ReactTestRenderer, label: string): ReactTestInstance | undefined =>
  r.root.findAll((n) => typeof n.props.onPress === 'function' && (n.props.accessibilityLabel === label || n.findAllByType(Text).some((t) => [t.props.children].flat(3).join('') === label)))[0];
const mount = (el: React.ReactElement) => {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => { r = TestRenderer.create(el); });
  return r;
};

describe('ChatVideoList', () => {
  const props = { onRetry: jest.fn(), onPlay: jest.fn() };
  beforeEach(() => { props.onRetry.mockReset(); props.onPlay.mockReset(); });

  it('tells the host who agreed to social media use and who did not, and counts them', () => {
    const r = mount(<ChatVideoList {...props} state="ready" videos={[video({ id: 'a', consentAt: '2026-12-22T10:00:00' }), video({ id: 'b', authorName: 'Guest' })]} />);
    expect(text(r)).toContain('Sender agreed it may be shared on your social media pages.');
    expect(text(r)).toContain('No agreement recorded for social media use');
    expect(text(r)).toContain('1 of 2 agreed to social media use');
    expect(text(r)).toContain('0:42');
  });

  it('plays a video from its row and offers no approve or hide', () => {
    const r = mount(<ChatVideoList {...props} state="ready" videos={[video()]} />);
    act(() => { press(r, 'Watch')!.props.onPress(); });
    expect(props.onPlay).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(press(r, 'Approve')).toBeUndefined();
    expect(press(r, 'Hide')).toBeUndefined();
  });

  it('shows empty, loading and error states', () => {
    expect(text(mount(<ChatVideoList {...props} state="ready" videos={[]} />))).toContain('No video messages in the chat yet.');
    const loading = mount(<ChatVideoList {...props} state="loading" videos={[]} />);
    expect(loading.root.findAll((n) => n.props.accessibilityLabel === 'Loading video messages').length).toBeGreaterThan(0);
    const err = mount(<ChatVideoList {...props} state="error" videos={[]} />);
    act(() => { press(err, 'Try again')!.props.onPress(); });
    expect(props.onRetry).toHaveBeenCalled();
  });
});

describe('ModerationQueue video wishes', () => {
  it('shows the agreement line on a video wish and none on a text wish', () => {
    const q = { state: 'ready' as const, onApprove: jest.fn(), onHide: jest.fn(), onRetry: jest.fn(), onPlay: jest.fn() };
    const withVideo = mount(<ModerationQueue {...q} wishes={[video({ consentAt: '2026-12-22T10:00:00' })]} />);
    expect(text(withVideo)).toContain('Sender agreed it may be shared');
    const textOnly = mount(<ModerationQueue {...q} wishes={[video({ type: 'text', videoUrl: undefined, message: 'Congrats' })]} />);
    expect(text(textOnly)).not.toContain('agreement');
    expect(text(textOnly)).not.toContain('Sender agreed');
  });
});

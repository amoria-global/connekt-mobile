import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import { VideoConsentModal } from './VideoConsentModal';
import { WISH_VIDEO_CONSENT } from './types';

const press = async (r: TestRenderer.ReactTestRenderer, label: string, times = 1) => {
  const node = r.root.findAll((n) => n.props?.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
  await act(async () => { for (let i = 0; i < times; i += 1) node.props.onPress(); });
};
const texts = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => String(t.props.children)).join(' ');

describe('VideoConsentModal', () => {
  it('shows the exact sentence the backend stores, and agreeing twice sends once', async () => {
    const onAgree = jest.fn();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<VideoConsentModal visible onAgree={onAgree} onCancel={() => undefined} />); });
    expect(texts(r)).toContain(WISH_VIDEO_CONSENT);
    await press(r, 'Agree and send', 2);
    expect(onAgree).toHaveBeenCalledTimes(1);
    // shown again for another video, it can be agreed to again
    await act(async () => { r.update(<VideoConsentModal visible={false} onAgree={onAgree} onCancel={() => undefined} />); });
    await act(async () => { r.update(<VideoConsentModal visible onAgree={onAgree} onCancel={() => undefined} />); });
    await press(r, 'Agree and send');
    expect(onAgree).toHaveBeenCalledTimes(2);
  });

  it('cancelling never counts as agreeing, and its label says what happens', async () => {
    const onAgree = jest.fn();
    const onCancel = jest.fn();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<VideoConsentModal visible onAgree={onAgree} onCancel={onCancel} cancelLabel="Don't send" />); });
    await press(r, "Don't send");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onAgree).not.toHaveBeenCalled();
  });
});

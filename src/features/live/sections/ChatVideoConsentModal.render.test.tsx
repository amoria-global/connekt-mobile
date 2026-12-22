import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

import { ChatVideoConsentModal } from './ChatVideoConsentModal';
import { WISH_VIDEO_CONSENT, WISH_VIDEO_CONSENT_MISSING } from '@/features/wishes/types';

const press = async (r: TestRenderer.ReactTestRenderer, label: string) => {
  const node = r.root.findAll((n) => n.props?.accessibilityLabel === label && typeof n.props.onPress === 'function')[0];
  await act(async () => node.props.onPress());
};
const texts = (r: TestRenderer.ReactTestRenderer) => r.root.findAllByType(Text).map((t) => String(t.props.children)).join(' ');

describe('ChatVideoConsentModal', () => {
  it('shows the agreement unticked and will not open the camera until it is ticked', async () => {
    const onConfirm = jest.fn();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<ChatVideoConsentModal visible onCancel={() => undefined} onConfirm={onConfirm} />); });
    expect(texts(r)).toContain(WISH_VIDEO_CONSENT);
    expect(texts(r)).toContain('Everyone watching sees it in the chat');
    await press(r, 'Record video');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(texts(r)).toContain(WISH_VIDEO_CONSENT_MISSING);
  });

  it('opens the camera once the box is ticked, and starts unticked again next time', async () => {
    const onConfirm = jest.fn();
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(<ChatVideoConsentModal visible onCancel={() => undefined} onConfirm={onConfirm} />); });
    await press(r, WISH_VIDEO_CONSENT);
    await press(r, 'Record video');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => { r.update(<ChatVideoConsentModal visible={false} onCancel={() => undefined} onConfirm={onConfirm} />); });
    await act(async () => { r.update(<ChatVideoConsentModal visible onCancel={() => undefined} onConfirm={onConfirm} />); });
    await press(r, 'Record video');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

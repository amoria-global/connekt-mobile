import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let mockPath = '/';
jest.mock('expo-router', () => ({ usePathname: () => mockPath }));
import { isQuietPath, useQuietWhile } from './quietTime';
import { useQuietTime } from './useQuietTime';

const Probe = () => <Text>{useQuietTime() ? 'quiet' : 'free'}</Text>;
const Work = ({ on }: { on: boolean }) => { useQuietWhile(on); return null; };

describe('quiet time', () => {
  it('holds while a payment sheet or an upload is on, and ends when the last one does', async () => {
    let r!: TestRenderer.ReactTestRenderer;
    const draw = (a: boolean, b: boolean) => <><Probe /><Work on={a} /><Work on={b} /></>;
    await act(async () => { r = TestRenderer.create(draw(true, true)); });
    const now = () => r.root.findByType(Text).props.children;
    expect(now()).toBe('quiet');
    await act(async () => r.update(draw(false, true)));
    expect(now()).toBe('quiet');
    await act(async () => r.update(draw(false, false)));
    expect(now()).toBe('free');
  });

  it('covers paying, live streams and identity checks, and no ordinary screen', () => {
    for (const p of ['/events/pay', '/events/live-stream', '/stream/control/1', '/payment/1', '/pay-on-tv', '/kyc']) expect(isQuietPath(p)).toBe(true);
    for (const p of ['/', '/events', '/event/1', '/payments', '/streams', '/profile']) expect(isQuietPath(p)).toBe(false);
  });
});

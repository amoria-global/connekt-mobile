import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

import PublicEventScreen from '@/app/(public)/event/[id]';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * The guest event screen keeps pace with the web event page: an upcoming free event offers Get notified in the top bar as
 * well as at the bottom, a free event says nothing needs buying, and a live-stream event that has not ended mentions the
 * 48-hour replay and the trust row. A paid event has no top-bar bell, and an ended event shows none of these.
 */
const mockSetReminder = jest.fn();
const mockSendWish = jest.fn();
const mockSendVideoWish = jest.fn();
const mockPick = jest.fn();
let mockParams: Record<string, string> = { id: 'e1' };
let mockUser: Record<string, string> | null = null;
let mockEventExtra: Record<string, unknown> = {};

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }) }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: { children?: React.ReactNode }) => children ?? null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/ui/Screen', () => ({ Screen: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/components/ui/live', () => {
  const { Text: T, Pressable } = require('react-native');
  return { LiveButton: ({ label }: { label: string }) => <Pressable><T>{label}</T></Pressable>, LivePill: ({ label }: { label: string }) => <T>{label}</T> };
});
jest.mock('@/features/notifications/push', () => ({ registerForPushNotifications: jest.fn() }));
jest.mock('@/features/events/reminder', () => ({
  clearReminder: jest.fn(),
  getReminder: jest.fn(async () => null),
  isValidReminderEmail: () => true,
  setReminder: (...a: unknown[]) => mockSetReminder(...a),
}));
jest.mock('@/utils/deviceId', () => ({ getDeviceId: jest.fn(async () => 'device-1') }));
jest.mock('@/services/storage', () => ({ storage: { get: jest.fn(async () => null), set: jest.fn(async () => {}), remove: jest.fn(async () => {}) } }));
jest.mock('@/features/streams/pickShortVideo', () => ({ pickShortVideo: (...a: unknown[]) => mockPick(...a) }));
jest.mock('@/features/streams/api', () => ({
  checkAnonymousAccessStatus: jest.fn(),
  redeemGroupCode: jest.fn(),
  registerAnonymousViewer: jest.fn(),
  retryAnonymousDeviceAccess: jest.fn(),
  sendEventWish: (...a: unknown[]) => mockSendWish(...a),
  sendEventVideoWish: (...a: unknown[]) => mockSendVideoWish(...a),
}));
jest.mock('@/features/events/api', () => ({
  getPublicEventDetailed: jest.fn(async () => ({
    id: 'e1',
    title: 'Yubire Wedding',
    description: 'A long and lovely description of the day, with every detail a guest might want.',
    eventDate: '2999-01-02',
    startTime: '12:00',
    location: 'Kigali Convention Centre',
    eventStatus: 'PUBLISHED',
    eventTags: 'wedding,kigali',
    eventOrganizer: 'The Mugisha family',
    photographerName: 'Eric Mugisha',
    isPaid: false,
    ...mockEventExtra,
  })),
}));
jest.mock('@/store/auth', () => {
  const state = () => ({ user: mockUser, status: mockUser ? 'authenticated' : 'unauthenticated' });
  return {
    useAuth: Object.assign((sel: (s: ReturnType<typeof state>) => unknown) => sel(state()), { getState: state }),
    isApiError: (e: unknown) => !!e && typeof e === 'object' && 'message' in (e as object),
  };
});


const flat = (node: ReactTestInstance): string =>
  node
    .findAllByType(Text)
    .map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? '')))
    .join(' | ');
const mount = async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<PublicEventScreen />);
  });
  for (let i = 0; i < 3; i += 1) {
    await act(async () => {
      await new Promise((res) => setTimeout(res, 0));
    });
  }
  return r;
};
const byId = (r: TestRenderer.ReactTestRenderer, id: string) => r.root.findAll((n) => n.props?.testID === id);

beforeEach(() => {
  mockSetReminder.mockReset().mockResolvedValue(undefined);
  mockSendWish.mockReset().mockResolvedValue(undefined);
  mockSendVideoWish.mockReset().mockResolvedValue(undefined);
  mockPick.mockReset();
  mockParams = { id: 'e1' };
  mockUser = { id: 'u1' };
  mockEventExtra = {};
});

describe('web parity on the event screen', () => {
  it('an upcoming free event has Get notified in the top bar, and it sets the same reminder', async () => {
    const r = await mount();
    const bell = byId(r, 'topbar-get-notified').filter((n) => typeof n.props.onPress === 'function');
    expect(bell.length).toBeGreaterThan(0);
    await act(async () => {
      await bell[0].props.onPress();
    });
    expect(mockSetReminder).toHaveBeenCalledTimes(1);
  });

  it('a free event says nothing needs buying and carries the replay and trust notes', async () => {
    const r = await mount();
    const text = flat(r.root);
    expect(text).toContain('No purchase required');
    expect(text).toContain('48-hour replay');
    expect(text).toContain('Re-watch the full event for two days after it ends');
    expect(byId(r, 'trust-row').length).toBeGreaterThan(0);
    expect(text).toContain('24/7 support');
  });

  it('a paid event has no top-bar bell and does not claim free entry', async () => {
    mockEventExtra = { isPaid: true, streamFee: 5000, price: 5000 };
    const r = await mount();
    expect(byId(r, 'topbar-get-notified')).toHaveLength(0);
    expect(flat(r.root)).not.toContain('No purchase required');
  });

  it('an ended event shows neither the replay note nor the trust row', async () => {
    mockEventExtra = { eventStatus: 'COMPLETED' };
    const r = await mount();
    expect(byId(r, 'replay-note')).toHaveLength(0);
    expect(byId(r, 'trust-row')).toHaveLength(0);
    expect(byId(r, 'topbar-get-notified')).toHaveLength(0);
  });
});

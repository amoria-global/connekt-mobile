import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

import WishPageScreen from '@/app/(public)/wish/[id]';
import '@/test/autoUnmount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** The page a shared wish link opens: cover, title and date, the invited line only when a name was given, and a closed message. */
let mockParams: Record<string, string> = { id: 'e1' };
let mockEvent: Record<string, unknown> | Error = {};

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true }) }));
jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/ui/Screen', () => ({ Screen: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/services/storage', () => ({ storage: { get: jest.fn(async () => null), set: jest.fn(async () => {}), remove: jest.fn(async () => {}) } }));
jest.mock('@/features/streams/pickShortVideo', () => ({ pickShortVideo: jest.fn() }));
const mockSend = jest.fn();
const mockFlow = jest.fn();
const LINES = ['Congratulations on your wedding day!', 'Wishing you a lifetime of love and happiness.'];
const mockGet = jest.fn(async () => ({ action: 1, data: { suggestions: LINES } }));
jest.mock('@/api/client', () => ({ api: { get: (...a: unknown[]) => (mockGet as unknown as (...x: unknown[]) => unknown)(...a) } }));
jest.mock('@/features/wishes/WishCardFlow', () => ({ WishCardFlow: (p: unknown) => { mockFlow(p); return null; } }));
jest.mock('@/features/streams/api', () => ({ sendEventWish: (...a: unknown[]) => mockSend(...a), sendEventVideoWish: jest.fn() }));
jest.mock('@/features/events/api', () => ({
  getPublicEventDetailed: jest.fn(async () => {
    if (mockEvent instanceof Error) throw mockEvent;
    return mockEvent;
  }),
}));

const flat = (node: ReactTestInstance): string =>
  node
    .findAllByType(Text)
    .map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? '')))
    .join(' | ');
const mount = async () => {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(<WishPageScreen />);
  });
  await act(async () => {});
  return r;
};
const upcoming = { id: 'e1', title: 'Bible Revival Conference', eventDate: '2999-11-27', startTime: '16:11', eventStatus: 'PUBLISHED', eventPhoto: 'https://x/c.jpg' };

beforeEach(() => {
  mockParams = { id: 'e1' };
  mockEvent = { ...upcoming };
});

describe('the wish page and Wish invites', () => {
  it('shows the host-turned-off notice, with the cover, title and a View event link, and no form', async () => {
    mockEvent = { ...upcoming, allowWishInvites: false };
    const text = flat((await mount()).root);
    expect(text).toContain('Bible Revival Conference');
    expect(text).toContain('The host has turned off wish invites for this event');
    expect(text).toContain('View event →');
    expect(text).not.toContain('Create a Wish Card');
    expect(text).not.toContain('Invite someone else');
  });

  it('sends the wish with via=invite, the marker the server uses to refuse invite wishes when they are off', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    mockSend.mockResolvedValue(undefined);
    const r = await mount();
    const set = async (re: RegExp, v: string) => {
      const input = r.root.findAll((n) => typeof n.props?.onChangeText === 'function' && re.test(String(n.props.placeholder ?? '')))[0];
      await act(async () => input.props.onChangeText(v));
    };
    await set(/name/i, 'Grace');
    await set(/message/i, 'Congratulations');
    const send = r.root.findAll((n) => n.props?.title === 'Create a Wish Card ✨' && typeof n.props?.onPress === 'function')[0];
    await act(async () => send.props.onPress());
    // the plain send is gone: the card steps open with the guest's words, and the card carries the invite marker
    expect(mockSend).not.toHaveBeenCalled();
    expect(mockFlow).toHaveBeenCalledWith(expect.objectContaining({ eventId: 'e1', via: 'invite', message: 'Congratulations', name: 'Grace', visibility: 'public' }));
  });
});

describe('the wish page', () => {
  it('shows the title, the date and time and the wish form for an open event', async () => {
    const text = flat((await mount()).root);
    expect(text).toContain('Bible Revival Conference');
    expect(text).toContain('WED, 27 NOV 2999 · 4:11 PM');
    expect(text).toContain('Create a Wish Card');
    expect(text).toContain('View event →');
    expect(text).not.toContain('invited you');
  });

  it('says who invited you, from a sanitised name, and hides the line when the name is empty', async () => {
    mockParams = { id: 'e1', from: '<b>Grace</b>' };
    expect(flat((await mount()).root)).toContain('bGraceb invited you to send a wish for this event.');
    mockParams = { id: 'e1', from: '<>' };
    expect(flat((await mount()).root)).not.toContain('invited you');
  });

  it('closes for an ended event: the title stays, the form goes', async () => {
    mockEvent = { ...upcoming, eventDate: '2020-01-01', eventStatus: 'COMPLETED' };
    const text = flat((await mount()).root);
    expect(text).toContain('Bible Revival Conference');
    expect(text).toContain('Wishes for this event are closed');
    expect(text).not.toContain('Create a Wish Card');
    expect(text).toContain('View event →');
  });

  it('shows only the closed message when the event is not available (unpublished)', async () => {
    mockEvent = new Error('not available');
    const text = flat((await mount()).root);
    expect(text).toContain('Wishes for this event are closed');
    expect(text).not.toContain('Bible Revival');
  });
});

describe('the card message is never lost', () => {
  it('labels the box as the card text', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    const text = flat((await mount()).root);
    expect(text).toContain('Message on your card');
    expect(text).toContain('This is the text printed on your card');
  });

  it('closing the card steps before sending keeps the message, and Send Another Wish clears it', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    mockFlow.mockClear();
    const r = await mount();
    const field = () => r.root.findAll((n) => typeof n.props?.onChangeText === 'function' && /message/i.test(String(n.props.placeholder ?? '')))[0];
    await act(async () => r.root.findAll((n) => typeof n.props?.onChangeText === 'function' && /name/i.test(String(n.props.placeholder ?? '')))[0].props.onChangeText('Grace'));
    await act(async () => field().props.onChangeText('Congratulations on your day'));
    await act(async () => r.root.findAll((n) => n.props?.title === 'Create a Wish Card ✨' && typeof n.props?.onPress === 'function')[0].props.onPress());
    const props = () => mockFlow.mock.calls[mockFlow.mock.calls.length - 1][0] as { onClose: () => void; onAnother: () => void };
    await act(async () => props().onClose());
    expect(field().props.value).toBe('Congratulations on your day');
    await act(async () => r.root.findAll((n) => n.props?.title === 'Create a Wish Card ✨' && typeof n.props?.onPress === 'function')[0].props.onPress());
    await act(async () => props().onAnother());
    expect(field().props.value).toBe('');
  });
});

describe('ready-made lines for the card message', () => {
  const box = (r: { root: { findAll: (f: (n: { props?: Record<string, unknown> }) => boolean) => { props: Record<string, any> }[] } }) =>
    r.root.findAll((n) => typeof n.props?.onChangeText === 'function' && /message/i.test(String(n.props.placeholder ?? '')))[0];
  const chip = (r: { root: { findAll: (f: (n: { props?: Record<string, unknown> }) => boolean) => { props: Record<string, any> }[] } }, line: string) =>
    r.root.findAll((n) => n.props?.accessibilityLabel === `Use: ${line}` && typeof n.props?.onPress === 'function')[0];

  it('shows the lines the server picked and fills the box on a tap, replacing another suggestion', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    const r = await mount();
    expect(flat(r.root)).toContain('Need ideas? Tap a line to use it.');
    await act(async () => chip(r, LINES[0]).props.onPress());
    expect(box(r).props.value).toBe(LINES[0]);
    await act(async () => chip(r, LINES[1]).props.onPress());
    expect(box(r).props.value).toBe(LINES[1]);
  });

  it('adds after the words the guest typed', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    const r = await mount();
    await act(async () => box(r).props.onChangeText('Grace and Paul, we love you.'));
    await act(async () => chip(r, LINES[0]).props.onPress());
    expect(box(r).props.value).toBe('Grace and Paul, we love you. Congratulations on your wedding day!');
  });

  it('shows no lines when they cannot load', async () => {
    mockEvent = { ...upcoming, allowWishInvites: true };
    mockGet.mockRejectedValueOnce(new Error('offline'));
    const r = await mount();
    expect(flat(r.root)).not.toContain('Need ideas?');
  });
});


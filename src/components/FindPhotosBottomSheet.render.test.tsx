import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

/** The client's Discover sheet: new title and descriptions, and Explore only for a signed-in person. */
import '@/test/autoUnmount';
import { FindPhotosBottomSheet } from './FindPhotosBottomSheet';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mockStatus = 'authenticated';
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/store/auth', () => ({ useAuth: (sel: (s: { status: string }) => unknown) => sel({ status: mockStatus }), isApiError: () => false }));

const flat = (node: ReactTestInstance): string =>
  node.findAllByType(Text).map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');

async function mount() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<FindPhotosBottomSheet visible onClose={() => {}} getPhotosRoute="/find-my-photos" />); });
  return r;
}

describe('Discover sheet as rendered', () => {
  it('a signed-in person sees both options with the new wording', async () => {
    mockStatus = 'authenticated';
    const t = flat((await mount()).root);
    expect(t).toContain('Discover Your Next Favorite Moment');
    expect(t).toContain('Find My Memories');
    expect(t).toContain('Relive your favorite events. Find your photos using AI face search and purchase short video highlights.');
    expect(t).toContain('Explore Creative Content');
    expect(t).toContain('Discover and purchase stunning photos, short videos and drone footage from talented creators.');
  });

  it('a guest sees Find My Memories only', async () => {
    mockStatus = 'unauthenticated';
    const t = flat((await mount()).root);
    expect(t).toContain('Find My Memories');
    expect(t).not.toContain('Explore Creative Content');
  });
});

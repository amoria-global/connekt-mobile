import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

/** RENDERED cart sheet: Cart · n, Clear, the owned-items notice, the RWF total and the empty state. */
import '@/test/autoUnmount';
import { CartSheet } from './CartSheet';
import { useCart, useOwned } from './cart';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('@/features/payments/policy', () => ({ digitalPurchasesEnabled: true, giftsEnabled: true }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/components/ui/GlassCard', () => ({ ...jest.requireActual('@/components/ui/GlassCard'), GlassScene: ({ children }: { children?: React.ReactNode }) => children ?? null }));
jest.mock('@/features/photos/PhotoCheckoutSheet', () => ({ PhotoCheckoutSheet: () => null }));
jest.mock('@/store/auth', () => ({ useAuth: (sel: (s: { user: { id: string } }) => unknown) => sel({ user: { id: 'u1' } }), isApiError: () => false }));
jest.mock('@/services/storage', () => ({ storage: { get: async () => null, set: async () => undefined, remove: async () => undefined } }));
jest.mock('expo-video', () => ({ useVideoPlayer: () => ({ addListener: () => ({ remove: () => {} }), play: () => {}, muted: true }), VideoView: () => null }));
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///cache/', downloadAsync: async () => ({ status: 200, uri: 'x' }) }));
jest.mock('./api', () => ({
  ...jest.requireActual('./api'),
  fetchOwned: async (ids: string[]) => ids.filter(i => i === 'b'),
  fetchQuote: async () => ({ total: 6500, currency: 'RWF', groups: [], unavailable: [] }),
  fetchItem: async () => null,
}));

const mk = (id: string) => ({
  id, albumId: 'a', mediaType: 'PHOTO' as const, title: `Item ${id}`, categoryLabel: null, creatorName: 'Aline', creatorLogo: null,
  thumbnailUrl: null, previewUrl: null, previewVideoUrl: null, durationSeconds: null, aspectRatio: 1, priceAmount: 5, priceCurrency: 'USD', tags: [],
});
const flat = (node: ReactTestInstance): string =>
  node.findAllByType(Text).map(t => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');

async function mount() {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(<CartSheet onClose={() => {}} />); });
  await act(async () => { await new Promise(res => setTimeout(res, 0)); });
  return r;
}

beforeEach(() => { useCart.getState().clear(); useOwned.getState().setIds([]); });

describe('The cart sheet as rendered', () => {
  it('shows Cart · n, Clear, each row, the RWF total and Checkout', async () => {
    useCart.getState().add(mk('a'));
    useCart.getState().add(mk('c'));
    const text = flat((await mount()).root);
    expect(text).toContain('Cart · 2');
    expect(text).toContain('Clear');
    expect(text).toContain('Item a');
    expect(text).toMatch(/Checkout · .*6[,.]?500/);
    expect(text).toContain('Keep browsing');
  });

  it('takes out an item the account already owns, with a notice, and the count follows', async () => {
    useCart.getState().add(mk('a'));
    useCart.getState().add(mk('b'));
    const r = await mount();
    const text = flat(r.root);
    expect(useCart.getState().items.map(i => i.id)).toEqual(['a']);
    expect(text).toContain('Cart · 1');
    expect(text).toMatch(/already own was removed: Item b/);
  });

  it('an empty cart says so and offers Browse Explore', async () => {
    const text = flat((await mount()).root);
    expect(text).toContain('Your cart is empty.');
    expect(text).toContain('Browse Explore');
  });
});

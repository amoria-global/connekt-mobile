import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';
import '@/test/autoUnmount';

import { FreeAlbumUnlockCard, formatUnlockPrice } from './FreeAlbumUnlockCard';
import { getFreeAlbumUnlockQuote } from './freeAlbumUnlock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('./freeAlbumUnlock', () => ({ getFreeAlbumUnlockQuote: jest.fn(), startFreeAlbumUnlock: jest.fn() }));
// The checkout itself has its own tests; here it only has to appear when the card's button is pressed.
jest.mock('@/features/payments/CheckoutSheet', () => ({
  CheckoutSheet: ({ visible, amountLabel }: { visible: boolean; amountLabel?: string }) => {
    const { Text: T } = require('react-native');
    return visible ? <T>{`CHECKOUT ${amountLabel}`}</T> : null;
  },
}));
const mockPolicy = { digitalPurchasesEnabled: true };
jest.mock('@/features/payments/policy', () => ({
  get digitalPurchasesEnabled() {
    return mockPolicy.digitalPurchasesEnabled;
  },
}));

const quote = getFreeAlbumUnlockQuote as jest.Mock;
const text = (n: ReactTestInstance) =>
  n.findAllByType(Text).map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');

async function mount(props: { code?: string; archived?: boolean; onUnlocked?: () => void }) {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    r = TestRenderer.create(
      <FreeAlbumUnlockCard code={props.code ?? 'ABC123'} archived={props.archived ?? true} onUnlocked={props.onUnlocked ?? jest.fn()} />,
    );
  });
  return r;
}

describe('FreeAlbumUnlockCard (ALB-04)', () => {
  beforeEach(() => {
    quote.mockReset();
    mockPolicy.digitalPurchasesEnabled = true;
  });

  it('shows the server fee and opens the checkout from the button', async () => {
    quote.mockResolvedValue({ fee: 5000, currency: 'RWF' });
    const r = await mount({});
    expect(quote).toHaveBeenCalledWith('ABC123');
    expect(text(r.root)).toContain('This album is archived');
    expect(text(r.root)).toContain(`Unlock · ${formatUnlockPrice({ fee: 5000, currency: 'RWF' })}`);
    const btn = r.root.findAll((n) => typeof n.props?.onPress === 'function' && /Unlock/.test(String(n.props?.accessibilityLabel ?? '')))[0];
    await act(async () => { btn.props.onPress(); });
    expect(text(r.root)).toContain('CHECKOUT 5,000 RWF');
  });

  it('shows nothing when the album cannot be unlocked, so a wrong code reveals nothing', async () => {
    quote.mockResolvedValue(null);
    const r = await mount({});
    expect(r.toJSON()).toBeNull();
  });

  it('asks nothing and shows nothing when the screen is not showing the archived refusal', async () => {
    quote.mockResolvedValue({ fee: 5000, currency: 'RWF' });
    const r = await mount({ archived: false });
    expect(quote).not.toHaveBeenCalled();
    expect(r.toJSON()).toBeNull();
  });

  it('is absent when digital purchases are switched off', async () => {
    mockPolicy.digitalPurchasesEnabled = false;
    quote.mockResolvedValue({ fee: 5000, currency: 'RWF' });
    const r = await mount({});
    expect(quote).not.toHaveBeenCalled();
    expect(r.toJSON()).toBeNull();
  });
});

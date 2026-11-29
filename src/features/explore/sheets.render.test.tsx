import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { Text } from 'react-native';

/** RENDERED item sheet and "I already bought this" sheet: they mount, and a store build shows no price or Buy. */
import '@/test/autoUnmount';
import { ItemSheet } from './ItemSheet';
import { OwnedSheet } from './OwnedSheet';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mockDigital = false;
jest.mock('@/features/payments/policy', () => ({ get digitalPurchasesEnabled() { return mockDigital; }, giftsEnabled: true }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
const mockListeners: Record<string, (e?: unknown) => void> = {};
jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ addListener: (name: string, cb: (e?: unknown) => void) => { mockListeners[name] = cb; return { remove: () => {} }; }, play: () => {}, pause: () => {}, muted: true }),
  VideoView: () => null,
}));
jest.mock('expo-file-system/legacy', () => ({ cacheDirectory: 'file:///cache/', downloadAsync: async () => ({ status: 200, uri: 'file:///cache/x.mp4' }) }));
jest.mock('@/components/ui/GlassCard', () => ({ GlassScene: ({ children }: { children?: React.ReactNode }) => children ?? null }));
jest.mock('@/components/ui/GlassCard', () => ({ ...jest.requireActual('@/components/ui/GlassCard'), GlassScene: ({ children }: { children?: React.ReactNode }) => children ?? null }));
jest.mock('@/features/photos/PhotoCheckoutSheet', () => ({ PhotoCheckoutSheet: () => null }));
jest.mock('./saveToPhotos', () => ({ saveLinkToPhotos: async () => 'saved' }));
jest.mock('./api', () => ({
  ...jest.requireActual('./api'),
  unlockByCode: async () => ({
    refid: 'R', zipUrl: 'https://e.test/zip', maxDownloads: 5, viewExpiresAt: Date.now() + 23 * 3600e3, downloadExpiresAt: Date.now() + 7 * 86400e3,
    items: [{ id: 'p1', mediaType: 'PHOTO', title: 'Kigali dusk', thumbnailUrl: null, viewUrl: 'https://e.test/p1', downloadUrl: null }],
  }),
}));
jest.mock('@/utils/gallerySaver', () => ({ savePhotoToGallery: async () => ({ success: true }) }));

const photo = {
  id: 'p1', albumId: 'a', mediaType: 'PHOTO' as const, title: 'Kigali dusk', categoryLabel: 'Nature', creatorName: 'Aline Uwase', creatorLogo: null,
  thumbnailUrl: 'https://e.test/t.jpg', previewUrl: 'https://e.test/v.jpg', previewVideoUrl: null, durationSeconds: null, aspectRatio: 1.4,
  priceAmount: 5, priceCurrency: 'USD', tags: ['sunset'],
};
const clip = { ...photo, id: 'c1', mediaType: 'VIDEO' as const, previewVideoUrl: 'https://e.test/c.m3u8', durationSeconds: 102, previewSeconds: 10, fullDurationSeconds: 102 };

const flat = (node: ReactTestInstance): string =>
  node.findAllByType(Text).map((t) => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? ''))).join(' | ');

async function render(el: React.ReactElement) {
  let r!: TestRenderer.ReactTestRenderer;
  await act(async () => { r = TestRenderer.create(el); });
  return r;
}

describe('Explore sheets as rendered', () => {
  it('a store build shows a photo without a price or a Buy button', async () => {
    mockDigital = false;
    const text = flat((await render(<ItemSheet item={photo} saved={false} onSave={() => {}} onClose={() => {}} />)).root);
    expect(text).toContain('Kigali dusk');
    expect(text).toContain('#sunset');
    expect(text).not.toMatch(/\$|USD|price|Buy|cart|licen/i);
  });

  it('a store build shows a clip without a price or a Buy button', async () => {
    mockDigital = false;
    const text = flat((await render(<ItemSheet item={clip} saved onSave={() => {}} onClose={() => {}} />)).root);
    expect(text).not.toMatch(/\$|USD|price|Buy|cart|licen/i);
  });

  it('a web build shows the price, the Buy bar and the licence chip', async () => {
    mockDigital = true;
    const text = flat((await render(<ItemSheet item={photo} saved={false} onSave={() => {}} onClose={() => {}} />)).root);
    expect(text).toMatch(/\$5|5\.00|USD/);
    expect(text).toMatch(/Buy · /);
    expect(text).toMatch(/Personal & social/);
  });

  it('the "already bought" sheet mounts with the code field and the email recovery', async () => {
    mockDigital = false;
    const text = flat((await render(<OwnedSheet onClose={() => {}} />)).root);
    expect(text).toMatch(/I already bought this/);
    expect(text).toMatch(/unlock code/i);
    expect(text).toMatch(/Send me a link/);
    expect(text).not.toMatch(/\$|price|Buy now|checkout|cart/i);
  });

  it('the paid screen opens by itself with the code, shows the time left and the code, and saves to Photos', async () => {
    mockDigital = true;
    const r = await render(<OwnedSheet onClose={() => {}} initialCode="ABCD1234" />);
    const text = flat(r.root);
    expect(text).toMatch(/Your purchase is ready/);
    expect(text).toMatch(/Links expire in 22h|Links expire in 23h/);
    expect(text).toMatch(/Save all to Photos/);
    expect(text).toMatch(/ABCD1234/);
    expect(text).toMatch(/Kigali dusk/);
  });

  it('the item page shows the album and the place in it', async () => {
    mockDigital = false;
    const withAlbum = { ...photo, album: { id: 'al', title: 'Kigali Convention Centre (KCC)', position: 3, count: 8 } };
    const text = flat((await render(<ItemSheet item={withAlbum} saved={false} onSave={() => {}} onClose={() => {}} />)).root);
    expect(text).toContain('KCC');
    expect(text).toContain('3 / 8');
  });

  it('a clip shows its 10 second preview with the locked rest of the clip on the timeline', async () => {
    mockDigital = true;
    const text = flat((await render(<ItemSheet item={clip} saved={false} onSave={() => {}} onClose={() => {}} />)).root);
    expect(text).toContain('Preview · first 10 s');
    expect(text).toContain('0:00 / 0:10 preview');
    expect(text).toContain('1:42 after purchase');
  });

  it('when the preview ends a web build offers Buy, Add to cart, Unlock full clip and Replay', async () => {
    mockDigital = true;
    const r = await render(<ItemSheet item={clip} saved={false} onSave={() => {}} onClose={() => {}} />);
    await act(async () => { mockListeners.playToEnd?.(); });
    const text = flat(r.root);
    expect(text).toContain('Preview ended');
    expect(text).toContain('You watched the first 0:10 of 1:42');
    expect(text).toMatch(/Buy full clip · /);
    expect(text).toContain('Add to cart');
    expect(text).toContain('Already bought it?');
    expect(text).toContain('Unlock full clip');
    expect(text).toContain('Replay preview');
  });

  it('when the preview ends a store build shows only Unlock full clip and Replay, no price, Buy or cart', async () => {
    mockDigital = false;
    const r = await render(<ItemSheet item={clip} saved={false} onSave={() => {}} onClose={() => {}} />);
    await act(async () => { mockListeners.playToEnd?.(); });
    const text = flat(r.root);
    expect(text).toContain('Preview ended');
    expect(text).toContain('Unlock full clip');
    expect(text).toContain('Replay preview');
    expect(text).not.toMatch(/\$|USD|price|Buy|cart|purchase|licen/i);
  });
});

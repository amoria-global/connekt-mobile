import { useCart, useOwned } from './cart';
import type { ExploreItem } from './api';

const mk = (id: string, over: Partial<ExploreItem> = {}): ExploreItem => ({
  id, albumId: 'a', mediaType: 'PHOTO', title: `Item ${id}`, categoryLabel: null, creatorName: 'Aline', creatorLogo: null,
  thumbnailUrl: `https://e.test/${id}.jpg`, previewUrl: null, previewVideoUrl: null, durationSeconds: null, aspectRatio: 1,
  priceAmount: 5, priceCurrency: 'USD', tags: [], ...over,
});

beforeEach(() => { useCart.getState().clear(); useOwned.getState().setIds([]); });

describe('the Explore cart store', () => {
  it('adding twice is one item, and the first add raises the toast with Undo', () => {
    const { add } = useCart.getState();
    add(mk('a'));
    add(mk('a'));
    expect(useCart.getState().items.map(i => i.id)).toEqual(['a']);
    expect(useCart.getState().toast).toMatchObject({ kind: 'one', id: 'a' });
  });

  it('a tap on an item already in the cart removes it and clears the toast', () => {
    const { toggle } = useCart.getState();
    toggle(mk('a'));
    toggle(mk('a'));
    expect(useCart.getState().items).toEqual([]);
    expect(useCart.getState().toast).toBeNull();
  });

  it('Undo (remove) takes the item out and drops its toast', () => {
    const { add, remove } = useCart.getState();
    add(mk('a'));
    add(mk('b'));
    remove('b');
    expect(useCart.getState().items.map(i => i.id)).toEqual(['a']);
    expect(useCart.getState().toast).toBeNull();
  });

  it('addMany reports how many were new and skips the ones already in the cart', () => {
    const { add, addMany } = useCart.getState();
    add(mk('a'));
    expect(addMany([mk('a'), mk('b'), mk('c')])).toBe(2);
    expect(useCart.getState().items.map(i => i.id)).toEqual(['a', 'b', 'c']);
    expect(useCart.getState().toast).toMatchObject({ kind: 'many', n: 2 });
    expect(addMany([mk('b')])).toBe(0);
  });

  it('keeps the flight only when the add came from a tile', () => {
    const { add } = useCart.getState();
    add(mk('a'), { x: 10, y: 20 });
    expect(useCart.getState().flight).toMatchObject({ uri: 'https://e.test/a.jpg', x: 10, y: 20 });
    add(mk('b'));
    expect(useCart.getState().flight).toBeNull();
  });

  it('remembers owned ids without duplicates', () => {
    useOwned.getState().merge(['x', 'y']);
    useOwned.getState().merge(['y', 'z']);
    expect(useOwned.getState().ids).toEqual(['x', 'y', 'z']);
  });
});

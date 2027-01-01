import { BOOK_WORDS } from '../words/books';
import { ALBUM_WORDS } from '../words/album';
import { DESIGN_WORDS } from '../words/designs';
import { PHOTO_WORDS } from '../words/photos';
import { pagesOf as magazine, pairsOf, rowsOf } from '../photos/shapes';
import { bodyOf, clothOf, pagesOf } from './pages';

const photos = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
it.each([0, 1, 2, 3, 5, 24, 61])('a book of %i photos holds every photo once, in order', (n) => {
  for (const layout of ['grid', 'gallery-wall', 'leather', 'magazine', undefined]) {
    const leaves = pagesOf({ photos: photos(n), layout });
    expect(leaves[0].kind).toBe('title'); expect(leaves[leaves.length - 1].kind).toBe('end');
    expect(leaves.flatMap((l) => ('photos' in l ? l.photos.map((p) => p.id) : []))).toEqual(photos(n).map((p) => p.id));
  }
});
it('keeps the cloth of a book and tells how it stands', () => {
  expect(clothOf({ id: 'a', name: 'B' })).toEqual(clothOf({ id: 'a', name: 'B' }));
  expect([bodyOf({ status: 'COMPLETED' }), bodyOf({ status: 'PENDING_PAYMENT' }), bodyOf({ status: 'DRAFT' }), bodyOf({})]).toEqual(['box', 'tied', 'bench', 'bench']);
});

it.each([1, 2, 5, 12])('rows of %i photos fill the width and lose nobody', (n) => {
  const shapes = Array.from({ length: n }, (_, i) => [1.5, 0.66, 1, 3][i % 4]), rows = rowsOf(shapes, 390, 200, 4);
  expect(rows.flatMap((r) => r.items.map((x) => x.at))).toEqual(shapes.map((_, i) => i));
  rows.slice(0, -1).forEach((r) => expect(Math.round(r.items.reduce((s, x) => s + x.w, 0) + 4 * (r.items.length - 1))).toBe(390));
  for (const all of [magazine(n, 390, 6), pairsOf(n, 390, 14)]) expect(all.flatMap((r) => r.items.map((x) => x.at))).toEqual(shapes.map((_, i) => i));
});

const texts = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [String((x as (...a: unknown[]) => unknown)(2, 3, 4))] : x && typeof x === 'object' ? Object.values(x).flatMap(texts) : []);
it('the words are complete in three languages and carry no long dashes', () => {
  for (const all of [BOOK_WORDS, ALBUM_WORDS, DESIGN_WORDS, PHOTO_WORDS] as Record<'en' | 'fr' | 'es', object>[]) {
    for (const k of ['fr', 'es'] as const) expect(Object.keys(all[k]).sort()).toEqual(Object.keys(all.en).sort());
    for (const k of ['en', 'fr', 'es'] as const) for (const t of texts(all[k])) { expect(t).not.toMatch(/[—–]/); expect(t.trim()).not.toBe(''); }
  }
});

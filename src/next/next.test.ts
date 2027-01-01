import { NIGHT, DAY } from '@/theme/look';
import { rowsOf } from './rows';
import { ALBUM } from './sample';
import { WORDS } from './words';

const shape = (x: unknown): unknown => (Array.isArray(x) ? x.map(shape) : typeof x === 'function' ? `f${x.length}` : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
const texts = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [String(x(16, 412))] : x && typeof x === 'object' ? Object.values(x).flatMap(texts) : []);
const light = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe('the words of the new screens', () => {
  it('say the same in three languages', () => { expect(shape(WORDS.fr)).toEqual(shape(WORDS.en)); expect(shape(WORDS.es)).toEqual(shape(WORDS.en)); });
  it('have no long dashes, and every pen is closed', () => { for (const t of texts(WORDS)) { expect(t).not.toMatch(/[–—]/); expect((t.match(/\{/g) ?? []).length).toBe((t.match(/\}/g) ?? []).length); } });
  it('call nobody he or she', () => { for (const t of texts(WORDS.en)) expect(t).not.toMatch(/\b(he|she|his|her)\b/i); });
});
it.each([['night', NIGHT], ['day', DAY]])('can be read by %s', (_, l) => {
  for (const ground of [l.page, l.card, l.dial]) for (const ink of [l.ink, l.soft, l.mute, l.navy, l.pinkInk, l.good, l.wait]) expect({ ground, ink, ok: contrast(ground, ink) >= 4.5 }).toEqual({ ground, ink, ok: true });
  for (const fill of [l.pink, l.fill]) expect(contrast(fill, '#ffffff')).toBeGreaterThanOrEqual(4.5);
});
it.each([320, 390, 430, 820])('fills a wall of %i points with whole photos', (width) => {
  const rows = rowsOf(ALBUM, width, width * 0.52);
  expect(rows.flatMap((r) => r.items.map((x) => x.at))).toEqual(ALBUM.map((_, i) => i));
  for (const r of rows.slice(0, -1)) expect(r.items.reduce((n, x) => n + x.w, 0) + 4 * (r.items.length - 1)).toBeCloseTo(width, 3);
});

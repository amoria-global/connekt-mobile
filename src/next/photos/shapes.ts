/** How photos share the width of the phone: rows of about one height in which every photo keeps its own shape. */
export type Spot = { at: number; w: number };
export type Row = { h: number; items: Spot[] };

/** Nothing is so wide or so tall that it pushes its neighbours away. */
export const tame = (shape: number) => Math.min(1.9, Math.max(0.58, shape || 0.8));

/**
 * @param wish the height a row should have at most
 * @param extra what a frame adds on both sides of every photo
 */
export function rowsOf(shapes: number[], width: number, wish: number, gap: number, extra = 0, most = 4): Row[] {
  const out: Row[] = []; let row: number[] = [], sum = 0;
  const close = (last: boolean) => {
    const room = width - gap * (row.length - 1) - extra * 2 * row.length, full = room / sum, h = last ? Math.min(full, wish * 1.3) : full;
    out.push({ h, items: row.map((at) => ({ at, w: h * tame(shapes[at]) })) }); row = []; sum = 0;
  };
  shapes.forEach((s, at) => {
    row.push(at); sum += tame(s);
    if ((width - gap * (row.length - 1) - extra * 2 * row.length) / sum <= wish || row.length >= most) close(false);
  });
  if (row.length) close(true);
  return out;
}

/** A magazine: one photo over the whole page, then two, then three, and again. */
export function pagesOf(count: number, width: number, gap: number, from = 0): Row[] {
  const out: Row[] = [], beat = [1, 2, 1, 3]; let at = 0, i = from;
  while (at < count) {
    const n = Math.min(beat[i++ % beat.length], count - at), w = (width - gap * (n - 1)) / n;
    out.push({ h: n === 1 ? width * (i % 4 === 1 ? 1.2 : 0.72) : n === 2 ? w * 1.3 : w * 1.25, items: Array.from({ length: n }, (_, k) => ({ at: at + k, w })) }); at += n;
  }
  return out;
}

/** Pairs of one size, for prints that are all alike. */
export function pairsOf(count: number, width: number, gap: number): Row[] {
  const w = (width - gap) / 2, out: Row[] = [];
  for (let at = 0; at < count; at += 2) out.push({ h: w * 1.22, items: [at, at + 1].filter((x) => x < count).map((x) => ({ at: x, w })) });
  return out;
}

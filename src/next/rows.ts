import { SHAPE } from './sample';

export const GAP = 4;
/** Photos in rows of about one height, each in its own shape, filling the width exactly. */
export function rowsOf(ids: string[], width: number, wish: number): { h: number; items: { id: string; w: number; at: number }[] }[] {
  const out: { h: number; items: { id: string; w: number; at: number }[] }[] = []; let row: { id: string; at: number }[] = [], sum = 0;
  ids.forEach((id, at) => {
    row.push({ id, at }); sum += SHAPE[id] ?? 1;
    const h = (width - GAP * (row.length - 1)) / sum;
    if (h <= wish || at === ids.length - 1) { const real = Math.min(h, wish * 1.25); out.push({ h: real, items: row.map((x) => ({ ...x, w: real * (SHAPE[x.id] ?? 1) })) }); row = []; sum = 0; }
  });
  return out;
}

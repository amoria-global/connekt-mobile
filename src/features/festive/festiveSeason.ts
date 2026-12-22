import { FESTIVE_ICON_ENDS } from '@/utils/seasonalIcon';

/** The festive look starts on 1 December 2026, local time. */
export const FESTIVE_LOOK_STARTS = new Date(2026, 11, 1, 0, 0, 0, 0);

/**
 * True from 1 December 2026 through 5 January 2027, the same last day as the festive app icon, so the icon and the
 * in-app decorations come and go together. Outside the window nothing is drawn and nothing is animated.
 */
export function festiveLookActive(now: Date = new Date()): boolean {
  const t = now.getTime();
  return t >= FESTIVE_LOOK_STARTS.getTime() && t < FESTIVE_ICON_ENDS.getTime();
}

export type Flake = {
  /** 0 to 1, across the screen width. */
  x: number;
  /** A soft dot far away, a bigger dot in the middle, or a six armed crystal up close. */
  kind: 'dot' | 'crystal';
  /** 0 is the farthest layer, 2 the nearest. Nearer layers are bigger, brighter and fall faster. */
  layer: 0 | 1 | 2;
  size: number;
  opacity: number;
  /** Seconds for one fall from the top to the bottom. */
  fall: number;
  /** Pixels of side to side drift. */
  sway: number;
  /** 0 to 1, where in its fall the flake starts, so the screen is already snowing on the first frame. */
  phase: number;
  /** Degrees a crystal turns during one fall (0 for dots). */
  spin: number;
};

/** A tiny seeded generator, so the snow is the same on every launch and in every test. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Snow in three depth layers: about 45% far dots, 30% mid dots and the rest large crystals. */
export function makeFlakes(count: number, seed = 2026): Flake[] {
  const rnd = seeded(seed);
  const far = Math.round(count * 0.45);
  const mid = Math.round(count * 0.3);
  return Array.from({ length: count }, (_, i) => {
    const layer: 0 | 1 | 2 = i < far ? 0 : i < far + mid ? 1 : 2;
    const x = rnd();
    const phase = rnd();
    const wobble = rnd();
    const dir = rnd() > 0.5 ? 1 : -1;
    if (layer === 0) return { x, kind: 'dot', layer, size: 2.5 + wobble * 1.5, opacity: 0.55 + wobble * 0.2, fall: 16 + wobble * 8, sway: 5 + wobble * 8, phase, spin: 0 };
    if (layer === 1) return { x, kind: 'dot', layer, size: 4.5 + wobble * 2, opacity: 0.8 + wobble * 0.15, fall: 11 + wobble * 6, sway: 8 + wobble * 12, phase, spin: 0 };
    return { x, kind: 'crystal', layer, size: 15 + wobble * 8, opacity: 0.95, fall: 9 + wobble * 5, sway: 10 + wobble * 14, phase, spin: dir * (120 + wobble * 160) };
  });
}

export type GarlandBulb = {
  x: number;
  /** Where the socket meets the wire. */
  y: number;
  /** Index into the bulb colours. */
  color: number;
  /** 0 to 2: bulbs of one group twinkle together, so three layers animate instead of every bulb. */
  group: 0 | 1 | 2;
};

export type Garland = { path: string; bulbs: GarlandBulb[]; swags: number };

/**
 * A string of lights across the top of the screen: a wire draped in swags from edge to edge, with three bulbs on each
 * swag. `base` is the y of the wire where it is pinned, `sag` how far each swag dips below it.
 */
export function makeGarland(width: number, base: number, sag: number, colors: number, swagWidth = 78): Garland {
  const swags = Math.max(2, Math.round(width / swagWidth));
  const step = width / swags;
  let path = `M0 ${base}`;
  const bulbs: GarlandBulb[] = [];
  for (let i = 0; i < swags; i++) {
    const x0 = i * step;
    const x1 = x0 + step;
    const cx = (x0 + x1) / 2;
    const cy = base + 2 * sag;
    path += ` Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x1.toFixed(2)} ${base}`;
    [0.2, 0.5, 0.8].forEach((t, j) => {
      const u = 1 - t;
      const n = i * 3 + j;
      bulbs.push({
        x: u * u * x0 + 2 * u * t * cx + t * t * x1,
        y: u * u * base + 2 * u * t * cy + t * t * base,
        color: n % colors,
        group: (n % 3) as 0 | 1 | 2,
      });
    });
  }
  return { path, bulbs, swags };
}

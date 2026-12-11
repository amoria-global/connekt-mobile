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
  size: number;
  opacity: number;
  /** Seconds for one fall from the top to the bottom. */
  fall: number;
  /** Pixels of side to side drift. */
  sway: number;
  /** 0 to 1, where in its fall the flake starts, so the screen is already snowing on the first frame. */
  phase: number;
};

/** A tiny seeded generator, so the snow is the same on every launch and in every test. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function makeFlakes(count: number, seed = 2026): Flake[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, () => {
    const big = rnd() > 0.78;
    return {
      x: rnd(),
      size: big ? 4 + rnd() * 2 : 2 + rnd() * 2,
      opacity: big ? 0.85 : 0.45 + rnd() * 0.35,
      fall: 9 + rnd() * 9,
      sway: 6 + rnd() * 14,
      phase: rnd(),
    };
  });
}

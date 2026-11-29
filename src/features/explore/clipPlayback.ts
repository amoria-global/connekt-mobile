/** Small pure helpers for the clip player and the moving thumbnails, kept apart so they can be tested. */

/** "0:06 / 0:10". */
export function clockPair(a: number, b: number): string {
  const f = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
  return `${f(a)} / ${f(b)}`;
}

/** The share of the full length the preview covers, for the timeline (the rest is shown locked). */
export function previewShare(previewSeconds: number, fullSeconds?: number | null): number {
  if (!fullSeconds || fullSeconds <= previewSeconds) return 1;
  return Math.max(0.05, previewSeconds / fullSeconds);
}

/**
 * The one clip that moves: the card most in view, and only when it shows at least 60% of itself. `rows` are the visible
 * cards with the share of each on screen; the first with the largest share at or above the threshold wins.
 */
export function pickPlaying(rows: { id: string; visible: number }[], threshold = 0.6): string | null {
  let best: { id: string; visible: number } | null = null;
  for (const r of rows) if (r.visible >= threshold && (!best || r.visible > best.visible)) best = r;
  return best ? best.id : null;
}

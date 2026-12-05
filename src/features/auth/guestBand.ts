import { spacing } from '@/theme';

/**
 * How much of the screen the sign-in photo band, with the guest cards on it, keeps. Half on a normal phone; a short phone
 * cannot spare that much next to the form, so it keeps less and scrolls. The form keeps its natural height under the band
 * and the band takes whatever is left, so the cards never get less than this.
 */
export function guestBandRatio(windowH: number): number {
  if (windowH >= 780) return 0.5;
  if (windowH >= 700) return 0.44;
  return 0.38;
}

/**
 * The height of each of the two card rows (one wide card above two half-width ones): what is left of the band after the
 * logo bar and the spacing, shared by the two rows, never smaller than a card can be read at nor taller than looks right.
 */
export function guestCardHeight(windowH: number, topInset: number): number {
  const chrome = topInset + spacing.sm + 44 + spacing.lg + spacing.lg;
  const rows = (windowH * guestBandRatio(windowH) - chrome - spacing.sm) / 2;
  return Math.round(Math.max(92, Math.min(150, rows)));
}

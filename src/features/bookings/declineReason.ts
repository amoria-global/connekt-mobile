/**
 * The reason a photographer gives when they decline. Optional (BKG-20): a chip, a typed note, or nothing. Nothing is sent
 * as no reason, never an invented one, so the client is not told "Not available" when the photographer said nothing.
 */
export const DECLINE_REASON_CHIPS = [
  'Already booked on that date',
  'Outside my service area',
  'Not the kind of work I do',
  'Budget does not fit',
] as const;

/** A typed note wins over a chip; blank means no reason (undefined). */
export function declineReason(chip: string | null, typed: string): string | undefined {
  const t = typed.trim();
  if (t) return t.slice(0, 300);
  return chip?.trim() || undefined;
}

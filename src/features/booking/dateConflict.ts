import { api } from '@/api/client';
import type { ApiEnvelope } from '@/types';
import type { BookedDate } from '@/features/photographers/api';

/** The day a picked date falls on, as the server writes it: YYYY-MM-DD in the person's own calendar. */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Whether the photographer is already full on this day. Without includePartial the server lists full days only. */
export function isFullyBooked(rows: BookedDate[] | undefined, day: string): boolean {
  return (rows ?? []).some((r) => (r.date ?? r.eventDate ?? '').slice(0, 10) === day && r.isFullDay !== false);
}

/**
 * Asks the server whether the photographer is booked solid on one day, before the person fills in the rest of the form.
 * `undefined` means the lookup failed, which is not the same as free: the caller carries on and the server, which always
 * checks again on submit, stays the authority.
 */
export async function lookupDayConflict(photographerId: string, day: string): Promise<boolean | undefined> {
  try {
    const res = await api.get<ApiEnvelope<unknown>>(
      `/public/photographers/${encodeURIComponent(photographerId)}/booked-dates?from=${encodeURIComponent(day)}&to=${encodeURIComponent(day)}`,
    );
    const data = res?.data as unknown;
    const rows = Array.isArray(data) ? data : Array.isArray((data as { data?: unknown })?.data) ? (data as { data: BookedDate[] }).data : undefined;
    if (!rows) return undefined;
    return isFullyBooked(rows as BookedDate[], day);
  } catch {
    return undefined;
  }
}

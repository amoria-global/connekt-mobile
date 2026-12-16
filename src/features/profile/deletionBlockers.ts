/**
 * Why an account cannot be deleted yet (ACC-04). The backend lists every reason with an `area`; each area is a screen where
 * the person can finish the step, so the list doubles as a to-do with a link per line. It comes from
 * `GET /customer/profile/deletion-check` before the person confirms, and again in the 409 body of `DELETE /customer/profile`
 * if something changed in between.
 */
import { api } from '@/api/client';

export type DeletionArea = 'wallet' | 'bookings' | 'payments' | 'events';

export type DeletionBlocker = {
  code: string;
  area: DeletionArea;
  count: number;
  message: string;
};

/** Where each area is fixed in the app. */
export const AREA_ROUTE: Record<DeletionArea, string> = {
  wallet: '/wallet',
  bookings: '/bookings',
  payments: '/payments',
  events: '/events',
};

export const AREA_LABEL: Record<DeletionArea, string> = {
  wallet: 'Open wallet',
  bookings: 'Open bookings',
  payments: 'Open payments',
  events: 'Open events',
};

const AREAS = new Set<string>(['wallet', 'bookings', 'payments', 'events']);

/** Keeps only well-formed entries, so a malformed or newer-than-the-app answer never shows a broken row. */
export function parseBlockers(raw: unknown): DeletionBlocker[] {
  if (!Array.isArray(raw)) return [];
  const out: DeletionBlocker[] = [];
  for (const item of raw) {
    const b = item as Partial<DeletionBlocker> | null;
    if (!b || typeof b.code !== 'string' || typeof b.message !== 'string' || !b.message) continue;
    if (typeof b.area !== 'string' || !AREAS.has(b.area)) continue;
    out.push({ code: b.code, area: b.area as DeletionArea, count: Number(b.count) || 0, message: b.message });
  }
  return out;
}

/** The blockers carried by a refused deletion, or null when the failure was something else. */
export function blockersFromError(err: unknown): DeletionBlocker[] | null {
  const body = (err as { body?: { errorCode?: unknown; blockers?: unknown } } | null)?.body;
  if (!body || body.errorCode !== 'ACCOUNT_DELETE_BLOCKED') return null;
  return parseBlockers(body.blockers);
}

type CheckEnvelope = { action?: number; data?: { canDelete?: boolean; blockers?: unknown } | null };

/**
 * What stops this account from being deleted right now. An answer that cannot be read is treated as "nothing known", not as
 * "nothing in the way": the delete itself is still checked by the server, so the worst case is the person finds out on tap.
 */
export async function getDeletionBlockers(): Promise<DeletionBlocker[]> {
  try {
    const res = await api.get<CheckEnvelope>('/customer/profile/deletion-check');
    if (res?.action !== 1) return [];
    return parseBlockers(res.data?.blockers);
  } catch {
    return [];
  }
}

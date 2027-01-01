/** Days a photographer has closed: nobody can book them then. The same list as on the website (`/photographer/blocked-dates`). */
import { api, requireOk } from '@/api/client';

type Envelope = { action?: number; message?: string; data?: unknown };
const AT = '/photographer/blocked-dates';

/** Days as yyyy-MM-dd, both ends included. */
export async function listClosedDays(from: string, to: string): Promise<string[]> {
  const res = requireOk(await api.get<Envelope>(`${AT}?from=${from}&to=${to}`));
  return Array.isArray(res.data) ? res.data.filter((d): d is string => typeof d === 'string') : [];
}
export async function closeDay(date: string): Promise<void> { requireOk(await api.post<Envelope>(AT, { date })); }
export async function openDay(date: string): Promise<void> { requireOk(await api.delete<Envelope>(`${AT}?date=${date}`)); }

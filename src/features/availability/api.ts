/** Weekly availability calls. The routes take one day at a time; the backend answers HTTP 200 with action 0 on a refusal. */
import { api, requireOk } from '@/api/client';
import { diffWeek, parseSaved, type Op, type SavedWindow, type WeekPlan } from './weekly';

type Envelope = { action?: number; message?: string; data?: unknown };

export async function fetchSavedAvailability(): Promise<SavedWindow[]> {
  const res = requireOk(await api.get<Envelope>('/photographer/profile-summary'));
  const data = res.data && typeof res.data === 'object' ? (res.data as Record<string, unknown>) : {};
  return parseSaved(data.availabilities);
}

async function send(op: Op): Promise<void> {
  if (op.kind === 'delete') {
    requireOk(await api.post<Envelope>(`/photographer/delete-availability/${encodeURIComponent(op.id)}`, {}));
    return;
  }
  const body = { dayOfWeek: op.day, startTime: op.start, endTime: op.end };
  const path = op.kind === 'add' ? '/photographer/add-availability' : `/photographer/update-availability/${encodeURIComponent(op.id)}`;
  requireOk(await api.post<Envelope>(path, body));
}

/** Applies the plan one call at a time (never in parallel, so a failure leaves a known state). Returns how many calls ran. */
export async function saveWeek(saved: SavedWindow[], plan: WeekPlan): Promise<number> {
  const ops = diffWeek(saved, plan);
  for (const op of ops) await send(op);
  return ops.length;
}

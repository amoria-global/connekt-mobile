/**
 * Weekly working hours a photographer offers clients, one window per day. Pure helpers: the same three backend routes the
 * dashboard uses (add, update, delete) take one day at a time, so saving turns "what is saved" and "what the photographer
 * wants" into the smallest list of calls. BKG-19.
 */
export const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
export type Day = (typeof DAYS)[number];

export type SavedWindow = { id: string; day: Day; start: string; end: string };
export type DayPlan = { enabled: boolean; start: string; end: string };
export type WeekPlan = Record<Day, DayPlan>;

export const DEFAULT_START = '09:00';
export const DEFAULT_END = '17:00';

/** "09:00:00" or "9:00" to "09:00"; anything unreadable is null. */
export function normaliseTime(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** "09:00" to "9:00 AM" for display. */
export function formatTime(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

export function toDate(t: string): Date {
  const [h, m] = t.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export function fromDate(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** The saved windows from the profile payload. Rows for an unknown day or with unreadable times are skipped. */
export function parseSaved(raw: unknown): SavedWindow[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedWindow[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const day = typeof o.dayOfWeek === 'string' ? (o.dayOfWeek.toUpperCase() as Day) : null;
    const start = normaliseTime(o.startTime);
    const end = normaliseTime(o.endTime);
    if (typeof o.id !== 'string' || !day || !DAYS.includes(day) || !start || !end) continue;
    out.push({ id: o.id, day, start, end });
  }
  return out;
}

export function planFromSaved(saved: SavedWindow[]): WeekPlan {
  const plan = {} as WeekPlan;
  for (const d of DAYS) plan[d] = { enabled: false, start: DEFAULT_START, end: DEFAULT_END };
  const seen = new Set<Day>();
  for (const w of saved) {
    if (seen.has(w.day)) continue; // a doubled day shows its first window, the one diffWeek keeps
    seen.add(w.day);
    plan[w.day] = { enabled: true, start: w.start, end: w.end };
  }
  return plan;
}

/** An enabled day must end after it starts. Returns the first offending day, or null. */
export function firstInvalidDay(plan: WeekPlan): Day | null {
  for (const d of DAYS) if (plan[d].enabled && plan[d].end <= plan[d].start) return d;
  return null;
}

export type Op =
  | { kind: 'add'; day: Day; start: string; end: string }
  | { kind: 'update'; id: string; day: Day; start: string; end: string }
  | { kind: 'delete'; id: string };

/**
 * What to send to move from `saved` to `plan`. A day with several saved windows (older data) keeps the first and deletes
 * the rest, so the week reads as one window per day afterwards.
 */
export function diffWeek(saved: SavedWindow[], plan: WeekPlan): Op[] {
  const ops: Op[] = [];
  for (const d of DAYS) {
    const rows = saved.filter((w) => w.day === d);
    const want = plan[d];
    if (!want.enabled) {
      for (const r of rows) ops.push({ kind: 'delete', id: r.id });
      continue;
    }
    if (rows.length === 0) {
      ops.push({ kind: 'add', day: d, start: want.start, end: want.end });
      continue;
    }
    const [keep, ...extra] = rows;
    if (keep.start !== want.start || keep.end !== want.end) {
      ops.push({ kind: 'update', id: keep.id, day: d, start: want.start, end: want.end });
    }
    for (const r of extra) ops.push({ kind: 'delete', id: r.id });
  }
  return ops;
}

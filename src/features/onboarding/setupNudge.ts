/**
 * New photographers who stop at the phone number from sign-up make up most of the profiles stuck at 8 percent. The
 * profile setup used to be reachable only from a banner on the Profile tab, which they never opened. So the app now
 * opens the setup by itself when a photographer signs in with an unfinished profile, at most once a day and only a
 * few times, and it never interrupts a screen that is already part of the setup or a deep link they came for.
 */
export const NUDGE_BELOW_PERCENT = 90;
export const NUDGE_MIN_GAP_MS = 20 * 60 * 60 * 1000;
export const NUDGE_MAX_TIMES = 5;

export type NudgeState = { lastAt: number; count: number };

export function shouldOpenSetup(input: {
  isPhotographer: boolean;
  isCollaboratorWorkspace: boolean;
  completion: number | null | undefined;
  pathname: string;
  state: NudgeState | null;
  now: number;
}): boolean {
  if (!input.isPhotographer || input.isCollaboratorWorkspace) return false;
  if (input.completion == null || input.completion >= NUDGE_BELOW_PERCENT) return false;
  // Only from the first screen after sign-in, never over something they opened on purpose.
  if (input.pathname !== '/' && input.pathname !== '/home' && input.pathname !== '/(tabs)') return false;
  const s = input.state;
  if (!s) return true;
  if (s.count >= NUDGE_MAX_TIMES) return false;
  return input.now - s.lastAt >= NUDGE_MIN_GAP_MS;
}

export function parseNudgeState(raw: string | null | undefined): NudgeState | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<NudgeState>;
    if (typeof v.lastAt === 'number' && typeof v.count === 'number') return { lastAt: v.lastAt, count: v.count };
  } catch {
    // A damaged value is the same as none: the nudge simply starts over.
  }
  return null;
}

export function nextNudgeState(prev: NudgeState | null, now: number): NudgeState {
  return { lastAt: now, count: (prev?.count ?? 0) + 1 };
}

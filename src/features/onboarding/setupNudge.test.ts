import { NUDGE_MAX_TIMES, nextNudgeState, parseNudgeState, shouldOpenSetup } from './setupNudge';

const base = {
  isPhotographer: true,
  isCollaboratorWorkspace: false,
  completion: 8,
  pathname: '/',
  state: null,
  now: 1_000_000_000,
};
const DAY = 24 * 60 * 60 * 1000;

describe('opening the profile setup by itself', () => {
  it('opens it for a photographer with an unfinished profile who has not been nudged', () => {
    expect(shouldOpenSetup(base)).toBe(true);
  });

  it('leaves everyone else alone', () => {
    expect(shouldOpenSetup({ ...base, isPhotographer: false })).toBe(false);
    expect(shouldOpenSetup({ ...base, isCollaboratorWorkspace: true })).toBe(false);
    expect(shouldOpenSetup({ ...base, completion: 90 })).toBe(false);
    expect(shouldOpenSetup({ ...base, completion: null })).toBe(false);
  });

  it('never interrupts a screen they opened on purpose', () => {
    expect(shouldOpenSetup({ ...base, pathname: '/opportunities/abc' })).toBe(false);
    expect(shouldOpenSetup({ ...base, pathname: '/profile-setup' })).toBe(false);
  });

  it('waits a day between nudges and stops after a few', () => {
    const lastAt = base.now - 2 * 60 * 60 * 1000;
    expect(shouldOpenSetup({ ...base, state: { lastAt, count: 1 } })).toBe(false);
    expect(shouldOpenSetup({ ...base, state: { lastAt: base.now - DAY, count: 1 } })).toBe(true);
    expect(shouldOpenSetup({ ...base, state: { lastAt: base.now - DAY, count: NUDGE_MAX_TIMES } })).toBe(false);
  });

  it('survives a damaged stored value', () => {
    expect(parseNudgeState('not json')).toBeNull();
    expect(parseNudgeState(null)).toBeNull();
    expect(parseNudgeState(JSON.stringify({ lastAt: 5, count: 2 }))).toEqual({ lastAt: 5, count: 2 });
    expect(nextNudgeState(null, 9)).toEqual({ lastAt: 9, count: 1 });
    expect(nextNudgeState({ lastAt: 1, count: 2 }, 9)).toEqual({ lastAt: 9, count: 3 });
  });
});

import { festiveLookActive, makeFlakes } from './festiveSeason';

describe('festiveLookActive', () => {
  it('is off before December and on from 1 December 2026', () => {
    expect(festiveLookActive(new Date(2026, 10, 30, 23, 59))).toBe(false);
    expect(festiveLookActive(new Date(2026, 11, 1, 0, 0))).toBe(true);
  });
  it('stays on through the whole of 5 January 2027 and is off from the 6th, like the festive icon', () => {
    expect(festiveLookActive(new Date(2027, 0, 5, 23, 59))).toBe(true);
    expect(festiveLookActive(new Date(2027, 0, 6, 0, 0))).toBe(false);
  });
});

describe('makeFlakes', () => {
  it('makes the same snow every time, inside the screen and with readable sizes', () => {
    const a = makeFlakes(24);
    expect(makeFlakes(24)).toEqual(a);
    expect(a).toHaveLength(24);
    for (const f of a) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThan(1);
      expect(f.size).toBeGreaterThanOrEqual(2);
      expect(f.size).toBeLessThanOrEqual(6);
      expect(f.opacity).toBeGreaterThan(0.3);
      expect(f.fall).toBeGreaterThan(8);
    }
  });
});

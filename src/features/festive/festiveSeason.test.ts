import { festiveDark, festiveLight } from '@/theme/festive';
import { festiveLookActive, makeFlakes, makeGarland } from './festiveSeason';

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
    const a = makeFlakes(32);
    expect(makeFlakes(32)).toEqual(a);
    expect(a).toHaveLength(32);
    for (const f of a) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThan(1);
      expect(f.size).toBeGreaterThanOrEqual(2);
      expect(f.size).toBeLessThanOrEqual(24);
      expect(f.opacity).toBeGreaterThan(0.5);
      expect(f.fall).toBeGreaterThan(8);
    }
  });
  it('layers the snow: far dots are small and slow, near crystals are big, fast and turn', () => {
    const a = makeFlakes(32);
    const far = a.filter((f) => f.layer === 0);
    const near = a.filter((f) => f.layer === 2);
    expect(far.length).toBeGreaterThan(8);
    expect(near.length).toBeGreaterThanOrEqual(6);
    expect(far.every((f) => f.kind === 'dot' && f.size < 4.5 && f.spin === 0)).toBe(true);
    expect(near.every((f) => f.kind === 'crystal' && f.size >= 15 && f.spin !== 0)).toBe(true);
    expect(Math.max(...near.map((f) => f.fall))).toBeLessThan(Math.min(...far.map((f) => f.fall)));
  });
});

describe('makeGarland', () => {
  it('drapes whole swags edge to edge with three bulbs each, all on screen and below the pin line', () => {
    const g = makeGarland(390, 41, 9, 5);
    expect(g.swags).toBe(5);
    expect(g.bulbs).toHaveLength(15);
    expect(g.path.startsWith('M0 41')).toBe(true);
    for (const b of g.bulbs) {
      expect(b.x).toBeGreaterThan(0);
      expect(b.x).toBeLessThan(390);
      expect(b.y).toBeGreaterThan(41);
      expect(b.y).toBeLessThanOrEqual(41 + 9 + 0.001);
    }
  });
  it('spreads the colours and the twinkle groups evenly', () => {
    const g = makeGarland(390, 41, 9, 5);
    for (let c = 0; c < 5; c++) expect(g.bulbs.filter((b) => b.color === c)).toHaveLength(3);
    for (let k = 0; k < 3; k++) expect(g.bulbs.filter((b) => b.group === k)).toHaveLength(5);
  });
  it('still makes a garland on a narrow screen', () => {
    expect(makeGarland(120, 10, 9, 5).swags).toBeGreaterThanOrEqual(2);
  });
});

describe('festive colours per scheme', () => {
  it('gives light mode a darker snow edge and deeper gold, since white snow cannot be seen on a light screen', () => {
    expect(festiveDark.snow).toBe('#FFFFFF');
    expect(festiveLight.snow).not.toBe('#FFFFFF');
    expect(festiveLight.snowEdge).not.toBe(festiveLight.snow);
    expect(festiveLight.driftEdgeWidth).toBeGreaterThan(0);
    expect(festiveLight.sparkleEdge).not.toBe(festiveDark.sparkleEdge);
  });
});

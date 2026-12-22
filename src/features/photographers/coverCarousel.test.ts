import { readFileSync } from 'fs';
import { join } from 'path';

jest.mock('expo-image', () => ({ Image: () => null }));
import { loadedUpTo } from './CoverCarousel';

describe('photographer covers', () => {
  it('load the cover alone until someone swipes, then one picture ahead', () => {
    expect(loadedUpTo(0, false, 5)).toBe(1);
    expect(loadedUpTo(0, true, 5)).toBe(2);
    expect(loadedUpTo(2, true, 5)).toBe(4);
    expect(loadedUpTo(4, true, 5)).toBe(5);
  });
  it('never fetch pictures ahead of time, and a list card does not move by itself', () => {
    const read = (f: string) => readFileSync(join(__dirname, f), 'utf8');
    expect(read('CoverCarousel.tsx')).not.toContain('prefetch(');
    expect(read('PhotographerCard.tsx')).not.toMatch(/<CoverCarousel[^>]*\bauto\b/);
  });
});

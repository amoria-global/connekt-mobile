import { clockPair, pickPlaying, previewShare } from './clipPlayback';

describe('clip playback helpers', () => {
  it('labels the preview clock', () => {
    expect(clockPair(6, 10)).toBe('0:06 / 0:10');
    expect(clockPair(-3, 102)).toBe('0:00 / 1:42');
  });
  it('sizes the unlocked share of the timeline, never empty and never past the full length', () => {
    expect(previewShare(10, 102)).toBeCloseTo(0.098, 2);
    expect(previewShare(10, 8)).toBe(1);
    expect(previewShare(10, null)).toBe(1);
    expect(previewShare(1, 1000)).toBe(0.05);
  });
  it('plays only the card most in view, and only from 60% visible', () => {
    expect(pickPlaying([{ id: 'a', visible: 0.5 }, { id: 'b', visible: 0.55 }])).toBeNull();
    expect(pickPlaying([{ id: 'a', visible: 0.7 }, { id: 'b', visible: 0.95 }])).toBe('b');
    expect(pickPlaying([])).toBeNull();
  });
});

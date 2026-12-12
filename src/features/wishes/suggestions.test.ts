import { applySuggestion } from './suggestions';

const LINES = ['Best wishes to you!', 'Wishing you joy and happiness.'];

describe('applySuggestion', () => {
  it('fills an empty box', () => {
    expect(applySuggestion('', LINES[0], LINES)).toBe('Best wishes to you!');
    expect(applySuggestion('  ', LINES[0], LINES)).toBe('Best wishes to you!');
  });
  it('replaces another suggested line instead of stacking them', () => {
    expect(applySuggestion(LINES[0], LINES[1], LINES)).toBe(LINES[1]);
  });
  it('adds after what the guest typed, never throwing it away', () => {
    expect(applySuggestion('Grace and Paul, we love you.', LINES[0], LINES)).toBe('Grace and Paul, we love you. Best wishes to you!');
  });
  it('falls back to the line alone when the two together would be too long', () => {
    expect(applySuggestion('x'.repeat(490), LINES[0], LINES)).toBe(LINES[0]);
  });
});

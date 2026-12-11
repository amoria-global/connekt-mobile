import { guestBandRatio, guestCardHeight } from './guestBand';

describe('sign-in photo band', () => {
  it('keeps half the screen on a normal phone and less on a short one', () => {
    expect(guestBandRatio(874)).toBe(0.5);
    expect(guestBandRatio(844)).toBe(0.5);
    expect(guestBandRatio(740)).toBe(0.44);
    expect(guestBandRatio(667)).toBe(0.38);
  });

  it('makes the cards much larger than the old 108, within a readable range', () => {
    const tall = guestCardHeight(874, 59);
    expect(tall).toBeGreaterThanOrEqual(120);
    expect(tall).toBeLessThanOrEqual(150);
    // two rows of cards plus the logo bar still fit inside the band
    const band = 874 * 0.5;
    expect(59 + 8 + 44 + 16 + 16 + tall * 2 + 8).toBeLessThanOrEqual(band + 1);
    expect(guestCardHeight(667, 20)).toBeGreaterThanOrEqual(92);
  });
});

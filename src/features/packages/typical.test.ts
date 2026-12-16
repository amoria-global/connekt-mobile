import { contentsOf, retarget, typicalPackage } from './typical';

describe('typical package presets', () => {
  it('gives every standard tier numbers that shrink as the tier goes down', () => {
    for (const session of ['STUDIO', 'OUTDOOR'] as const) {
      const photos = ['Diamond', 'Gold', 'Silver', 'Premium', 'Basic'].map((t) => typicalPackage(session, t).includedPhotos);
      expect([...photos].sort((x, y) => y - x)).toEqual(photos);
    }
  });

  it('writes the included lines from the same numbers', () => {
    const p = typicalPackage('OUTDOOR', 'Gold');
    expect(p.items).toEqual([
      '8 hours outdoor event coverage',
      '350 edited high-resolution photos',
      '1 edited video',
      'Delivery within 7 days',
    ]);
    expect(typicalPackage('STUDIO', 'Basic').items).toEqual([
      '1 hour indoor studio session',
      '10 edited high-resolution photos',
      'Delivery within 2 days',
    ]);
  });

  it('starts a custom title from Gold', () => {
    expect(typicalPackage('STUDIO', 'My Own Name')).toEqual(typicalPackage('STUDIO', 'Gold'));
    expect(typicalPackage('OUTDOOR', null)).toEqual(typicalPackage('OUTDOOR', 'Gold'));
  });

  it('follows a new tier or session while the fields are untouched', () => {
    const from = typicalPackage('OUTDOOR', 'Diamond');
    const to = typicalPackage('STUDIO', 'Gold');
    expect(retarget(contentsOf(from), from, to)).toEqual(contentsOf(to));
  });

  it('keeps what the photographer typed', () => {
    const from = typicalPackage('OUTDOOR', 'Diamond');
    const to = typicalPackage('OUTDOOR', 'Basic');
    const typed = { ...contentsOf(from), includedPhotos: '999', items: ['My own list'] };
    const out = retarget(typed, from, to);
    expect(out.includedPhotos).toBe('999');
    expect(out.items).toEqual(['My own list']);
    expect(out.durationHours).toBe(String(to.durationHours));
    expect(out.deliveryDays).toBe(String(to.deliveryDays));
  });
});

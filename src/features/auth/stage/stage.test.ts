import { goodPassword, sharpness } from './Rules';
import { kindOf, STAGE_WORDS } from './words';
import { walls } from '@/theme/walls';

const shape = (o: unknown): unknown => (typeof o === 'function' ? 'f' : Array.isArray(o) ? o.map(shape) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : 's');
describe('the wall over the sign-in screens', () => {
  it('says everything in English, French and Spanish, without long dashes', () => {
    expect(Object.keys(STAGE_WORDS)).toEqual(['en', 'fr', 'es']);
    for (const l of ['fr', 'es']) expect(shape(STAGE_WORDS[l])).toEqual(shape(STAGE_WORDS.en));
    expect(JSON.stringify(STAGE_WORDS)).not.toMatch(/[–—]/);
  });
  it('gives each account its own thing', () => { expect(['Client', 'User', 'Event-coordinator', 'Coordinator', 'Photographer', undefined].map(kindOf)).toEqual(['Client', 'Client', 'Coordinator', 'Coordinator', 'Photographer', 'face']); });
  it('asks of a password what the website asks, and gets sharper on the way', () => {
    expect(goodPassword('Sunny*Lens26', true)).toBe(true); expect(goodPassword('sunny*26', true)).toBe(false); expect(goodPassword('sunny*26')).toBe(true);
    expect(sharpness('')).toBe(0); expect(sharpness('Su')).toBeLessThan(sharpness('Sunny*')); expect(sharpness('Sunny*Lens2026')).toBe(1);
  });
  it('has a wall for everybody, by day and by night', () => { expect(Object.keys(walls.light)).toEqual(Object.keys(walls.dark)); });
});

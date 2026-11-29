import type { ExploreItem } from './api';
import { cardTitles, niceName, originalSpec, shortAlbum, timeLeft } from './titles';

const base = { albumId: 'a', mediaType: 'PHOTO' as const, categoryLabel: null, creatorName: 'Sky', creatorLogo: null, thumbnailUrl: null, previewUrl: null,
  previewVideoUrl: null, durationSeconds: null, aspectRatio: 1, priceAmount: 5, priceCurrency: 'USD', tags: [] };
const mk = (id: string, o: Partial<ExploreItem> = {}): ExploreItem => ({ ...base, id, title: 'Kigali Convention Centre (KCC)', ...o });
const album = (position: number) => ({ id: 'al', title: 'Kigali Convention Centre (KCC)', position, count: 8 });

describe('album position on cards', () => {
  it('shortens an album name to its abbreviation', () => {
    expect(shortAlbum('Kigali Convention Centre (KCC)')).toBe('KCC');
    expect(shortAlbum('Sunset')).toBe('Sunset');
  });
  it('an item whose title is only its album name shows album and place, so no two cards read alike', () => {
    const t = cardTitles([mk('1', { album: album(1), titleIsOwn: false }), mk('2', { album: album(2), titleIsOwn: false })], () => 'Photo');
    expect(t.get('1')).toBe('KCC · 1/8');
    expect(t.get('2')).toBe('KCC · 2/8');
  });
  it('an item with its own title keeps it', () => {
    expect(cardTitles([mk('1', { title: 'Golden hour', album: album(3) })], () => 'Photo').get('1')).toBe('Golden hour');
  });
  it('identical titles with no album are told apart', () => {
    const t = cardTitles([mk('1', { title: 'Dusk' }), mk('2', { title: 'Dusk' })], () => 'Photo');
    expect(new Set(t.values()).size).toBe(2);
  });
});

describe('item facts', () => {
  it('reads the ORIGINAL size and megapixels', () => {
    expect(originalSpec(mk('1', { original: { width: 6000, height: 4000, megapixels: 24, format: 'JPEG' } }))).toEqual({ dims: '6000 × 4000 px', mp: '24 MP', format: 'JPEG' });
    expect(originalSpec(mk('1'))).toBeNull();
  });
  it('capitalised creator names read as names', () => {
    expect(niceName('SKY EDITION VISUAL ARTS')).toBe('Sky Edition Visual Arts');
    expect(niceName('Aline Uwase')).toBe('Aline Uwase');
  });
});

describe('time left on a link', () => {
  it('counts down in the largest two units and is empty once passed', () => {
    expect(timeLeft(2 * 86400e3 + 4 * 3600e3)).toBe('2d 4h');
    expect(timeLeft(5 * 3600e3 + 12 * 60e3)).toBe('5h 12m');
    expect(timeLeft(9 * 60e3 + 30e3)).toBe('9m 30s');
    expect(timeLeft(0)).toBe('');
    expect(timeLeft(-5)).toBe('');
  });
});

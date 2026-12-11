import { isBelowFloor, qualityMessage, screenAssets } from './imageQuality';

describe('image quality (on device)', () => {
  it('uses the server floors, by megapixels', () => {
    expect(isBelowFloor(1920, 1080, 'delivery')).toBe(false);
    expect(isBelowFloor(1600, 1200, 'delivery')).toBe(true);
    expect(isBelowFloor(1080, 1920, 'delivery')).toBe(false);
    expect(isBelowFloor(1280, 400, 'cover')).toBe(false);
    expect(isBelowFloor(600, 300, 'cover')).toBe(true);
    expect(isBelowFloor(320, 320, 'profile')).toBe(false);
    expect(isBelowFloor(200, 200, 'profile')).toBe(true);
  });
  it('splits a pick, keeps unknown sizes, names the rejects', () => {
    const r = screenAssets([
      { uri: 'file:///a.jpg', fileName: 'a.jpg', width: 4000, height: 3000 },
      { uri: 'file:///b.jpg', fileName: 'b.jpg', width: 800, height: 600 },
      { uri: 'file:///c.jpg', width: null, height: null },
    ], 'delivery');
    expect(r.ok.map((x) => x.uri)).toEqual(['file:///a.jpg', 'file:///c.jpg']);
    expect(r.rejected).toEqual([{ name: 'b.jpg', width: 800, height: 600 }]);
    expect(qualityMessage(r.rejected, 'delivery')).toContain('b.jpg (800x600)');
    expect(qualityMessage(r.rejected, 'delivery')).not.toMatch(/[\u2013\u2014]/);
  });
});

describe('card photo floor', () => {
  it('needs half a megapixel, what the card frame shows', () => {
    expect(isBelowFloor(800, 640, 'cardPhoto')).toBe(false);
    expect(isBelowFloor(1200, 900, 'cardPhoto')).toBe(false);
    expect(isBelowFloor(640, 480, 'cardPhoto')).toBe(true);
    expect(qualityMessage([{ name: 'a.jpg', width: 640, height: 480 }], 'cardPhoto')).toContain('0.5 MP (about 800x640)');
  });
});


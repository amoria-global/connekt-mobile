import { readFileSync } from 'fs';
import { join } from 'path';

jest.mock('react-native-webview', () => ({ WebView: () => null }));
import { pageJson } from './DirectBookingMapView';

describe('names on the map stay text', () => {
  it('cannot close the script tag, and read back the same', () => {
    const name = '</script><b>"\'&\u2028';
    const out = pageJson([{ name }]);
    expect(out).not.toMatch(/[<>&\u2028]/);
    expect(JSON.parse(out)).toEqual([{ name }]);
  });
  it('the page escapes every value it builds markup from', () => {
    const src = readFileSync(join(__dirname, 'DirectBookingMapView.tsx'), 'utf8');
    expect(src).not.toMatch(/JSON\.stringify\((photographers|client)/);
    expect(src).not.toContain('onerror=');
    expect(src).toContain('esc(priceLabel)');
  });
});

import { readFileSync } from 'fs';
import path from 'path';

/**
 * The live viewer: three things that stranded people. The screen read the event once, so a viewer who arrived early never
 * saw the stream start and one who was watching never saw it end. A correct invite code was never accepted. And a viewer
 * who backed out of paying was shown "Start watching", then a message written for developers.
 */
const read = (f: string) => readFileSync(path.join(__dirname, '../../..', f), 'utf8').replace(/\r\n/g, '\n');
const stream = read('src/app/(public)/events/live-stream.tsx');
const eventPage = read('src/app/(public)/event/[id].tsx');

describe('the stream screen', () => {
  it('looks at the event again every 15 seconds until it has ended, and only swaps what changed', () => {
    expect(stream).toMatch(/const \[liveState, setLiveState\] = useState/);
    expect(stream).toMatch(/prev && prev\.eventStatus === d\.eventStatus && prev\.streamStatus === d\.streamStatus/);
    expect(stream).toMatch(/setInterval\(tick, 15000\);\s*return \(\) => \{\s*cancelled = true;\s*clearInterval\(handle\);\s*\};\s*\}, \[id, status\.isEnded, status\.isCancelled\]\);/);
  });

  it('decides live and ended from the freshest status, not the first read', () => {
    expect(stream).toMatch(/const raw = \(\(liveState \? liveState\.eventStatus : ev\?\.eventStatus\) \|\| ''\)\.toUpperCase\(\);/);
    expect(stream).toMatch(/\[event\.data, liveState\]\);/);
  });

  it('lets a valid invite code in even before the stream has an address, and says when a code is refused', () => {
    expect(stream).toMatch(/\} else if \(validation\.valid\) \{[\s\S]{0,400}?setAccessGranted\(true\);/);
    expect(stream).not.toMatch(/validation\.valid && validation\.hlsManifestUrl\)/);
    expect(stream).toMatch(/setTokenError\(isApiError\(e\) \? e\.message : 'We could not check that code\./);
  });

  it('never shows the viewer a message written for developers', () => {
    expect(stream).not.toMatch(/Backend returned hasAccess|Tell support which event id/);
  });
});

describe('the event page', () => {
  it('counts a viewer as having access only when the server says so, not because an id was saved', () => {
    expect(eventPage).toMatch(/checkAnonymousAccessStatus\(id, viewerId, await getDeviceId\(\)\)/);
    expect(eventPage).toMatch(/const hasPurchasedAccess = viewerPaid \|\| !!savedGroupCode;/);
    expect(eventPage).not.toMatch(/const hasPurchasedAccess = !!viewerId;/);
  });
});

import { isPreview, originOf } from './address';
import { guard, isReal } from './guard';
import appJson from '../../app.json';
import { env } from '@/config/env';

const appConfig = require('../../app.config.js') as (a: { config: Record<string, any> }) => Record<string, any>;
const IDS = (require('../../preview/devApp') as { IDS: { ios: string; android: string } }).IDS;
const as = (variant: string | undefined) => {
  const was = process.env.APP_VARIANT;
  if (variant) process.env.APP_VARIANT = variant; else delete process.env.APP_VARIANT;
  try { return appConfig({ config: JSON.parse(JSON.stringify(appJson.expo)) }); } finally { if (was === undefined) delete process.env.APP_VARIANT; else process.env.APP_VARIANT = was; }
};

describe('the real app', () => {
  it('is exactly app.json, whatever the preview needs', () => expect(as(undefined)).toEqual(appJson.expo));
  it('talks to the real server', () => { expect(isPreview).toBe(false); expect(env.apiBaseUrl).toContain('https://backend.connekyt.com'); expect(env.webBaseUrl).toBe('https://connekyt.com'); });
});

describe('Connekyt Dev', () => {
  const dev = as('development');
  it('has its own name, icon and ids, so it stands beside the real app', () => {
    expect(dev.name).toBe('Connekyt Dev'); expect(dev.icon).not.toBe(appJson.expo.icon); expect(dev.scheme).not.toBe(appJson.expo.scheme);
    expect(dev.ios.bundleIdentifier).toBe(IDS.ios); expect(dev.android.package).toBe(IDS.android);
    expect(IDS.ios).not.toBe(appJson.expo.ios.bundleIdentifier); expect(IDS.android).not.toBe(appJson.expo.android.package);
  });
  it('takes no links, updates or notifications of the real app', () => {
    expect(dev.updates).toEqual({ enabled: false }); expect(dev.ios.associatedDomains).toBeUndefined(); expect(dev.android.intentFilters).toBeUndefined();
    expect(dev.ios.googleServicesFile).toBeUndefined(); expect(dev.android.googleServicesFile).toBeUndefined();
  });
  it('has the same native parts and the launch fix for iOS 27', () => { expect(dev.plugins.slice(0, -1)).toEqual(appJson.expo.plugins); expect(dev.plugins.at(-1)).toEqual(['expo-dev-client', { addGeneratedScheme: false }]); expect(JSON.stringify(dev.plugins)).toContain('"enableSceneSupport":true'); });
});

describe('the lock', () => {
  it('knows our real servers in every form', () => {
    for (const x of ['https://backend.connekyt.com/api/remote/x', 'https://connekyt.com', 'http://dashboard.connekyt.com:443/a', 'wss://backend.connekyt.com/ws', 'https://a@connekyt.com/', 'https://customer-1.cloudflarestream.com/x', { url: 'https://connekyt.com/x' }, new URL('https://backend.connekyt.com/')]) expect(isReal(x)).toBe(true);
    for (const x of ['http://172.20.10.4:8081/__pretend/api/remote/x', 'https://abc.exp.direct/__pretend', 'https://notconnekyt.com/', 'https://example.com/?u=connekyt.com', 'file:///a', '/x', null, undefined]) expect(isReal(x)).toBe(false);
  });
  it('lets nothing out, by fetch or by the older way', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ask = jest.fn(async () => 'answer'), open = jest.fn(), place = { fetch: ask as unknown as typeof fetch, XMLHttpRequest: { prototype: { open } } };
    guard(place);
    await expect(place.fetch('https://backend.connekyt.com/api/remote/auth/signup', { method: 'POST' })).rejects.toThrow('does not talk to the real');
    expect(ask).not.toHaveBeenCalled(); await expect(place.fetch('http://10.0.0.2:8081/__pretend/x')).resolves.toBe('answer');
    expect(() => place.XMLHttpRequest.prototype.open('POST', 'https://backend.connekyt.com/upload')).toThrow(); expect(open).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

it('finds the computer from the address the code came from', () => {
  expect(originOf('http://172.20.10.4:8081/index.bundle?platform=ios', null)).toBe('http://172.20.10.4:8081');
  expect(originOf('https://abc-8081.exp.direct/index.bundle', 'x')).toBe('https://abc-8081.exp.direct');
  expect(originOf(null, '10.10.117.90:8081')).toBe('http://10.10.117.90:8081'); expect(originOf('file:///main.jsbundle', null)).toBeNull();
});

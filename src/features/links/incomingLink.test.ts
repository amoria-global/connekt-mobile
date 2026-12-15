jest.mock('@/services/storage', () => ({ storage: { get: async () => null, set: async () => undefined, remove: async () => undefined } }));
jest.mock('@/api/client', () => ({ api: { get: jest.fn() } }));
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));

import { incomingPath, planIncomingLink, webPathToAppHref } from './deferredLink';

/**
 * On Android the app claims every connekyt.com/user/* and dashboard.connekyt.com/user/* address, so a link the app had no
 * screen for fell to "not found" and the home screen. A password reset mail, an album invite, an event share and every
 * dashboard mail link all opened the home screen. iPhone opened them in the browser, where they worked.
 */
const reset = 'https://connekyt.com/user/auth/resetpswd?token=3f9a1c2e-77aa-4b1d-9c0e-1a2b3c4d5e6f';

describe('the password reset link', () => {
  it('opens the reset screen with the token as its code', () => {
    expect(webPathToAppHref('/user/auth/resetpswd?token=3f9a1c2e-77aa-4b1d-9c0e-1a2b3c4d5e6f'))
      .toBe('/(auth)/reset-password?code=3f9a1c2e-77aa-4b1d-9c0e-1a2b3c4d5e6f');
  });

  it('opens the reset screen without a code when the token is missing or not a token', () => {
    expect(webPathToAppHref('/user/auth/resetpswd')).toBe('/(auth)/reset-password');
    expect(webPathToAppHref('/user/auth/resetpswd?token=a%20b')).toBe('/(auth)/reset-password');
  });

  it('goes straight to the reset screen for a signed-out person, who has no other way to reach it', () => {
    expect(planIncomingLink(reset, false)).toEqual({
      kind: 'navigate',
      href: '/(auth)/reset-password?code=3f9a1c2e-77aa-4b1d-9c0e-1a2b3c4d5e6f',
    });
  });

  it('is finished on the website when the person is signed in to the app', () => {
    expect(planIncomingLink(reset, true)).toEqual({ kind: 'browser', url: reset });
  });
});

describe('other web links the app claims', () => {
  it('opens an album invite at once, signed in or not', () => {
    const url = 'https://connekyt.com/user/albums/free/981210';
    const want = { kind: 'navigate', href: '/(public)/find-photos?code=981210' };
    expect(planIncomingLink(url, false)).toEqual(want);
    expect(planIncomingLink(url, true)).toEqual(want);
  });

  it('opens an event share link', () => {
    expect(planIncomingLink('https://connekyt.com/user/events/view-event?id=abc123', false))
      .toEqual({ kind: 'navigate', href: '/(public)/event/abc123' });
  });

  it('sends a link the app has no screen for to the browser, never to the home screen', () => {
    for (const url of [
      'https://dashboard.connekyt.com/user/client/payments',
      'https://connekyt.com/user/auth/confirm-email?x=1',
      'https://connekyt.com/user/photographer/some-page',
    ]) {
      expect(planIncomingLink(url, false)).toEqual({ kind: 'browser', url });
      expect(planIncomingLink(url, true)).toEqual({ kind: 'browser', url });
    }
  });

  it('keeps the screens that need an account for after sign-in', () => {
    expect(planIncomingLink('https://connekyt.com/offers/abc123', false))
      .toEqual({ kind: 'pending', href: '/(app)/bookings?tab=opportunities&candidate=abc123' });
    expect(planIncomingLink('https://connekyt.com/offers/abc123', true))
      .toEqual({ kind: 'navigate', href: '/(app)/bookings?tab=opportunities&candidate=abc123' });
  });
});

describe('what is left to the router', () => {
  it('ignores empty links, app links and web links outside /user and the alias routes', () => {
    for (const url of [null, '', 'connekt://payment-callback', 'https://connekyt.com/', 'https://connekyt.com/about']) {
      expect(planIncomingLink(url, true)).toEqual({ kind: 'ignore' });
      expect(planIncomingLink(url, false)).toEqual({ kind: 'ignore' });
    }
  });

  it('reads the path of web and app links the same way the handler always did', () => {
    expect(incomingPath('https://connekyt.com/offers/9?ring=1')).toBe('/offers/9?ring=1');
    expect(incomingPath('connekt://offers/9')).toBe('/offers/9');
  });
});

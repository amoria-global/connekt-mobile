/**
 * Deferred deep links: a link or QR the person opened before the app was installed, carried through the install and
 * the sign-up, and delivered once they are in.
 *
 * The landing page saved where the visitor was going (the backend's /public/deferred-links) before sending them to the
 * store. On the first launch after an install the app asks for it back, by code from the Google Play referrer on
 * Android (exact) and by network match on iPhone (a best guess the server only gives when it is unambiguous). The answer
 * is a path on connekyt.com; it is turned into a screen here from a short fixed list, so nothing the server or a link
 * says can open an arbitrary route. The screen is kept on disk until the person is signed in (sign-up, the one-time
 * code, two-factor and app restarts all pass without a word of it), then the root layout takes it exactly once. It goes
 * stale after seven days.
 */
import { Platform } from 'react-native';
import { api } from '@/api/client';
import { storage } from '@/services/storage';
import type { ApiEnvelope } from '@/types';

const PENDING_KEY = 'connekt.pendingDestination';
const CHECKED_KEY = 'connekt.deferredLinkChecked';
const ATTEMPTS_KEY = 'connekt.deferredLinkAttempts';

export const PENDING_DESTINATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 3;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const RESET_TOKEN = /^[A-Za-z0-9._~-]{8,300}$/;

type ApplicationModule = {
  getInstallationTimeAsync(): Promise<Date>;
  getInstallReferrerAsync(): Promise<string>;
};

/**
 * expo-application ships with expo-notifications, so every installed build already carries its native half, but it is
 * not a dependency of its own in package.json (adding one would make the OTA gate demand a store build). It is read
 * lazily and defensively: if the native half were ever missing, the check simply runs without the install time and the
 * referrer instead of failing the app at startup.
 */
function application(): ApplicationModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-application') as ApplicationModule;
  } catch {
    return null;
  }
}

/** An album invite code as the website prints it (digits or letters, never a path). */
export const INVITE_CODE = /^[A-Za-z0-9_-]{3,64}$/;

/** A path on connekyt.com to the screen that shows it, or null when the app has no matching screen. */
export function webPathToAppHref(path: string): string | null {
  let url: URL;
  try {
    url = new URL(path, 'https://connekyt.com');
  } catch {
    return null;
  }
  if (url.origin !== 'https://connekyt.com') return null;
  const p = url.pathname.replace(/\/+$/, '');
  const wish = p.match(/^\/wish\/([^/]+)$/);
  if (wish && ID.test(wish[1])) {
    const from = (url.searchParams.get('from') ?? '').trim().slice(0, 40);
    return `/(public)/wish/${wish[1]}${from ? `?from=${encodeURIComponent(from)}` : ''}`;
  }
  if (p === '/user/events/view-event') {
    const id = url.searchParams.get('id') ?? url.searchParams.get('eventId') ?? '';
    if (!ID.test(id)) return null;
    return `/(public)/event/${id}${url.searchParams.get('src') === 'qr' ? '?src=qr' : ''}`;
  }
  if (p === '/user/events/live-stream' || p === '/pay-to-watch') {
    const id = url.searchParams.get('eventId') ?? url.searchParams.get('id') ?? '';
    return ID.test(id) ? `/(public)/event/${id}` : null;
  }
  const photobook = p.match(/^\/user\/events\/photobooks\/([^/]+)$/);
  if (photobook && ID.test(photobook[1])) return `/(app)/photobook/${photobook[1]}`;
  if (p === '/user/gallery/album') {
    const id = url.searchParams.get('id') ?? '';
    return ID.test(id) ? `/(app)/album/${id}` : null;
  }
  const join = p.match(/^\/user\/photographer\/collaborate\/join\/([^/]+)$/);
  if (join && ID.test(join[1])) return `/(app)/collaborate/join/${join[1]}`;
  // A free or paid album invite: the code travels with the link so the screen opens that album instead of an empty box.
  const free = p.match(/^\/user\/albums\/free\/([^/]+)$/);
  const inviteCode = free ? decodeURIComponent(free[1]) : (url.searchParams.get('code') ?? '').trim();
  if (p === '/user/find-my-photos' || free) {
    return INVITE_CODE.test(inviteCode) ? `/(public)/find-photos?code=${encodeURIComponent(inviteCode)}` : '/(public)/find-photos';
  }
  if (p === '/explore' || p.startsWith('/explore/') || p === '/user/browse-photos' || p.startsWith('/user/browse-photos/')) return '/(public)/explore';
  const offer = p.match(/^\/(?:user\/photographer\/)?(?:opportunities|offers|jobs)(?:\/([^/]+))?$/);
  if (offer) {
    if (!offer[1]) return '/(app)/bookings?tab=opportunities';
    return ID.test(offer[1]) ? `/(app)/bookings?tab=opportunities&candidate=${encodeURIComponent(offer[1])}` : null;
  }
  // The password reset mail links to /user/auth/resetpswd?token=...; the app's own reset screen takes the token as its code.
  if (p === '/user/auth/resetpswd') {
    const token = (url.searchParams.get('token') ?? url.searchParams.get('code') ?? '').trim();
    return RESET_TOKEN.test(token) ? `/(auth)/reset-password?code=${encodeURIComponent(token)}` : '/(auth)/reset-password';
  }
  const booking = p.match(/^\/bookings\/([^/]+)$/);
  if (booking && ID.test(booking[1])) return `/(app)/event/${booking[1]}`;
  const candidates = p.match(/^\/events\/([^/]+)\/candidates$/);
  if (candidates && ID.test(candidates[1])) return `/(app)/event/candidates?id=${candidates[1]}`;
  return null;
}

/** The path and query of a link the phone handed to the app, whatever its scheme. */
export function incomingPath(rawUrl: string): string {
  try {
    if (/^https?:\/\//i.test(rawUrl)) {
      const parsed = new URL(rawUrl);
      return `${parsed.pathname}${parsed.search}`;
    }
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(rawUrl)) return rawUrl.replace(/^[a-z][a-z0-9+.-]*:\/\/+/i, '/');
  } catch {
    // Keep rawUrl if URL parsing fails
  }
  return rawUrl;
}

export type IncomingLinkPlan =
  | { kind: 'ignore' }
  | { kind: 'navigate'; href: string }
  | { kind: 'pending'; href: string }
  | { kind: 'browser'; url: string };

const ALIAS_ROUTE = /^\/(?:offers|opportunities|jobs|user\/photographer\/opportunities)\/|^\/bookings\/[^/?#]+/i;

/**
 * What to do with a link the phone handed to the app. On Android the app claims every connekyt.com/user/* and
 * dashboard.connekyt.com/user/* address, so a link the app has no screen for used to fall to "not found" and land on the
 * home screen: a password reset mail, an album invite, an event share, a dashboard mail link, all opened the home screen.
 *
 *  - a link with a screen opens it; a signed-out person goes straight to the screens that need no account (public
 *    screens and the password reset) and waits for sign-in for the rest;
 *  - a link with no screen in the app goes to the website in the browser, which is where it was written to go;
 *  - a signed-in person tapping a reset link finishes it on the website, not in the signed-in app;
 *  - anything that is not a web link, and web links outside /user/ and the alias routes, are left to the router.
 */
export function planIncomingLink(rawUrl: string | null, authenticated: boolean): IncomingLinkPlan {
  if (!rawUrl) return { kind: 'ignore' };
  const isHttp = /^https?:\/\//i.test(rawUrl);
  const pathAndQuery = incomingPath(rawUrl);
  const isAlias = ALIAS_ROUTE.test(pathAndQuery);
  const isWebUserLink = isHttp && /^\/user\//i.test(pathAndQuery);
  if (!isAlias && !isWebUserLink) return { kind: 'ignore' };

  const mapped = webPathToAppHref(pathAndQuery);
  if (!mapped) return isWebUserLink ? { kind: 'browser', url: rawUrl } : { kind: 'ignore' };

  const isReset = mapped.startsWith('/(auth)/');
  if (authenticated) return isReset ? { kind: 'browser', url: rawUrl } : { kind: 'navigate', href: mapped };
  const needsNoAccount = isReset || mapped.startsWith('/(public)/');
  return needsNoAccount ? { kind: 'navigate', href: mapped } : { kind: 'pending', href: mapped };
}

/** The link code in a Google Play install referrer ("utm_source=...&dl=ABCDEFGHJK"), or null. */
export function codeFromInstallReferrer(referrer: string | null | undefined): string | null {
  if (!referrer) return null;
  const m = referrer.match(/(?:^|[&?])dl=([A-Z0-9]{6,12})(?:&|$)/);
  return m ? m[1] : null;
}

export async function setPendingDestination(href: string, now: number = Date.now()): Promise<void> {
  await storage.set(PENDING_KEY, JSON.stringify({ href, at: now }));
}

async function readPending(now: number): Promise<string | null> {
  const raw = await storage.get(PENDING_KEY);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as { href?: unknown; at?: unknown };
    if (typeof v.href === 'string' && typeof v.at === 'number' && now - v.at <= PENDING_DESTINATION_TTL_MS) return v.href;
  } catch {
    /* unreadable: treated as stale */
  }
  await storage.remove(PENDING_KEY);
  return null;
}

/** The waiting screen, left in place. */
export const peekPendingDestination = (now: number = Date.now()): Promise<string | null> => readPending(now);

/** Read and clear. Null when nothing is waiting or it went stale. */
export async function takePendingDestination(now: number = Date.now()): Promise<string | null> {
  const href = await readPending(now);
  if (href) await storage.remove(PENDING_KEY);
  return href;
}

type Answer = { matched: boolean; destination: string | null };

async function ask(path: string): Promise<Answer> {
  const res = await api.get<ApiEnvelope<{ matched?: unknown; destination?: unknown }>>(path, { skipAuth: true });
  if (res?.action !== 1) throw new Error('deferred link refused');
  const d = res.data ?? {};
  return { matched: d.matched === true, destination: typeof d.destination === 'string' ? d.destination : null };
}

/**
 * The one-time check on the first launch of an install: asks for the saved destination and keeps the screen it maps to.
 * Returns that screen's href when one was saved. A check is remembered per install (by its install time, so deleting and
 * reinstalling asks again even though iOS keeps the keychain), a failed attempt is retried on the next launch up to three
 * times, and nothing here can fail the app: every error ends quietly.
 */
export async function resolveDeferredLink(now: number = Date.now()): Promise<string | null> {
  try {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') return null;
    const app = application();
    const installedAt = String((await app?.getInstallationTimeAsync().catch(() => null))?.getTime?.() ?? 'unknown');
    if ((await storage.get(CHECKED_KEY)) === installedAt) return null;
    const attempts = Number((await storage.get(ATTEMPTS_KEY)) ?? '0') || 0;
    if (attempts >= MAX_ATTEMPTS) {
      await storage.set(CHECKED_KEY, installedAt);
      return null;
    }
    await storage.set(ATTEMPTS_KEY, String(attempts + 1));

    let answer: Answer = { matched: false, destination: null };
    const code = Platform.OS === 'android' ? codeFromInstallReferrer(await (app?.getInstallReferrerAsync() ?? Promise.resolve('')).catch(() => '')) : null;
    if (code) answer = await ask(`/public/deferred-links/${code}`);
    if (!answer.matched) answer = await ask(`/public/deferred-links/match?platform=${Platform.OS}`);

    await storage.set(CHECKED_KEY, installedAt);
    await storage.remove(ATTEMPTS_KEY);
    const href = answer.matched && answer.destination ? webPathToAppHref(answer.destination) : null;
    if (href) await setPendingDestination(href, now);
    return href;
  } catch {
    return null;
  }
}

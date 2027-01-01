import * as fs from 'fs';
import * as path from 'path';
import { isBlockedInSharedWorkspace } from '@/features/workspace/model';
import { allRooms, penSize, placeOf, roomAt } from './rooms';
import { SHELL_WORDS } from './words';

jest.mock('../kit', () => ({}));
const ROLES = ['Photographer', 'Client', 'Coordinator', 'Viewer', undefined] as const, APP = path.join(__dirname, '../../app');
/** The address a file answers to: groups in brackets are not part of it. */
const addresses = (dir: string, at = ''): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (e.isDirectory()) return addresses(path.join(dir, e.name), /^\(.*\)$/.test(e.name) ? at : `${at}/${e.name}`);
  const n = e.name.replace(/\.tsx?$/, ''); return n.startsWith('_') || n.startsWith('+') ? [] : [n === 'index' ? at || '/' : `${at}/${n}`];
});
/** Not a room: a page of something one has opened, a step of a deed, or a door from outside. Where it is reached from stands beside it. */
const PAGES: Record<string, string> = {
  '/album/new': 'the shutter of a photographer', '/content-album/new': 'sell', '/event/new': 'events', '/event/candidates': 'an event', '/event/geo-pricing': 'events', '/event/wishes': 'an event', '/host/new': 'hosted', '/package/new': 'packages', '/photobook/new': 'books', '/edit-profile': 'profile', '/profile-setup': 'profile', '/pay-on-tv': 'a code on a TV', '/workspace-picker': 'a login that only helps others',
  '/gallery': 'links; the room is /photos', '/browse-photos': 'links; the room is /explore', '/find-photos': 'a guest', '/donate': 'an event', '/join': 'a code', '/events/join': 'an event', '/events/live-stream': 'an event', '/events/pay': 'an event', '/workspace-setup': 'an email',
};
const SIGNING_IN = ['/login', '/login-code', '/signup', '/choose-role', '/forgot-password', '/reset-password', '/change-password', '/verify-otp', '/verify-totp', '/splash', '/terms', '/welcome'];

describe('the way to every room', () => {
  const files = addresses(APP).filter((a) => !a.includes('[') && !SIGNING_IN.includes(a)), rooms = new Set(ROLES.flatMap((r) => allRooms(placeOf(r)).map((x) => x.href.split('?')[0])));
  it('leaves no screen without a door', () => expect(files.filter((a) => !rooms.has(a) && !PAGES[a])).toEqual([]));
  it('leads nowhere that does not exist', () => expect([...rooms].filter((r) => !files.includes(r))).toEqual([]));
  it('names no page that is gone', () => expect(Object.keys(PAGES).filter((p) => !files.includes(p))).toEqual([]));
  it('has for each role what the menu before it had', () => {
    const was: Record<string, string[]> = {
      Photographer: ['/profile', '/streams', '/explore', '/packages', '/bookings', '/clients', '/collaborate', '/transactions', '/donations', '/notifications', '/preferences', '/events', '/wallet', '/inbox', '/availability', '/service-area'],
      Client: ['/profile', '/streams', '/explore', '/event/hybrid-wizard', '/photos', '/photographers', '/payments', '/donations', '/notifications', '/preferences', '/events', '/wallet', '/inbox'],
      Coordinator: ['/profile', '/streams', '/explore', '/calendar', '/event/hybrid-wizard', '/photos', '/photographers', '/payments', '/donations', '/notifications', '/preferences', '/events', '/wallet', '/inbox'],
    };
    for (const [role, all] of Object.entries(was)) { const now = allRooms(placeOf(role as 'Client')).map((r) => r.href.split('?')[0]); expect({ role, lost: all.filter((a) => !now.includes(a)) }).toEqual({ role, lost: [] }); }
  });
  it('gives the three most common jobs of each role one or two touches', () => {
    const near = (role: 'Client' | 'Photographer' | 'Coordinator') => { const p = placeOf(role); return [p.act.href, ...p.bar.map((r) => r.href), ...p.groups.flatMap((g) => g.rooms.map((r) => r.href))]; };
    expect(near('Client')).toEqual(expect.arrayContaining(['/find-my-photos', '/photos', '/photographers'])); expect(near('Photographer')).toEqual(expect.arrayContaining(['/album/new', '/bookings?tab=opportunities', '/withdraw'])); expect(near('Coordinator')).toEqual(expect.arrayContaining(['/host', '/events', '/photographers']));
  });
});

describe('in a shared workspace', () => {
  it.each([true, false])('shows no door the workspace keeps locked (helper: %s)', (collaborator) => {
    const p = placeOf('Photographer', { shared: true, collaborator });
    for (const r of [...p.bar, ...p.groups.flatMap((g) => g.rooms)]) expect({ href: r.href, locked: isBlockedInSharedWorkspace(r.href.split('?')[0], collaborator) }).toEqual({ href: r.href, locked: false });
    expect(new Set(p.bar.map((r) => r.key)).size).toBe(4);
  });
  it('puts the letters where the money was for a helper', () => expect(placeOf('Photographer', { shared: true, collaborator: true }).bar.map((r) => r.key)).toEqual(['studio', 'bookings', 'letters', 'you']));
});

it('knows which word of the dial a page belongs to', () => { const p = placeOf('Client'); expect(roomAt(p, '/')).toBe('home'); expect(roomAt(p, '/photos/')).toBe('photos'); expect(roomAt(p, '/profile')).toBe('you'); expect(roomAt(p, '/album/5')).toBeNull(); });

const shape = (x: unknown): unknown => (typeof x === 'function' ? `f${x.length}` : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
const texts = (x: unknown): string[] => (typeof x === 'string' ? [x] : typeof x === 'function' ? [String(x(3))] : x && typeof x === 'object' ? Object.values(x).flatMap(texts) : []);
it('says the same in three languages, without long dashes, and short enough for the dial', () => {
  expect(shape(SHELL_WORDS.fr)).toEqual(shape(SHELL_WORDS.en)); expect(shape(SHELL_WORDS.es)).toEqual(shape(SHELL_WORDS.en));
  for (const t of texts(SHELL_WORDS)) expect(t).not.toMatch(/[–—]/);
  for (const w of Object.values(SHELL_WORDS)) for (const r of ROLES) for (const room of placeOf(r).bar) expect(w.rooms[room.key].length).toBeLessThanOrEqual(8);
});

describe('the time that is left', () => {
  const { spell, THING_WORDS } = jest.requireActual('../things') as typeof import('../things');
  it('hides the seconds behind hours and never counts below nothing', () => { expect(spell(2 * 36e5 + 5 * 6e4 + 9e3, THING_WORDS.en)).toBe('2 h 05 min'); expect(spell(41 * 6e4 + 55e3, THING_WORDS.en)).toBe('41 min 55 s'); expect(spell(7e3, THING_WORDS.en)).toBe('7 s'); expect(spell(-5e3, THING_WORDS.en)).toBe('0 s'); });
  it('speaks three languages', () => { expect(Object.keys(THING_WORDS.fr)).toEqual(Object.keys(THING_WORDS.en)); expect(Object.keys(THING_WORDS.es)).toEqual(Object.keys(THING_WORDS.en)); });
});

it('never breaks a name, on a small phone with large letters either', () => { for (const [name, width, scale] of [['Patrick Nshuti', 340, 1], ['Mukandayisenga Uwase', 320, 1.6], ['Jo', 430, 1]] as const) { const longest = Math.max(...name.split(' ').map((x) => x.length)); expect(penSize(name, width, scale) * 0.72 * Math.min(1.6, scale) * longest).toBeLessThanOrEqual(width - 168); expect(penSize(name, width, scale)).toBeLessThanOrEqual(38); } });

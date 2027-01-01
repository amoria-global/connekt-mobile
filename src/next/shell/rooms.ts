/**
 * Where everything is. One list for the dial, the "You" room and the search, so they can never disagree (the dashboards do the same in
 * app/look/rooms.ts). A test holds it against the files of the app: no screen may exist without a way to it.
 *
 * What a shared workspace refuses is taken out here by the same rule that guards the routes, so nobody is shown a door that is locked.
 */
import type { Role } from '@/features/auth/role';
import { isBlockedInSharedWorkspace } from '@/features/workspace/model';
import type { Icon } from '../kit';

export type Count = 'news' | 'letters' | 'requests';
export type Room = { key: RoomKey; href: string; icon: Icon; count?: Count };
export type Act = { key: ActKey; href: string; icon: Icon; /** On air is red, everywhere. */ red?: boolean };
export type Group = { key: GroupKey; rooms: Room[] };
export type ActKey = 'findMe' | 'addPhotos' | 'goLive';
export type GroupKey = 'work' | 'plan' | 'kept' | 'money' | 'account' | 'help';
export type RoomKey =
  | 'home' | 'studio' | 'photos' | 'events' | 'bookings' | 'money' | 'wallet' | 'letters' | 'you'
  | 'requests' | 'calendar' | 'clients' | 'packages' | 'availability' | 'area' | 'sell' | 'team' | 'invite' | 'figures' | 'hosted' | 'streams'
  | 'photographers' | 'post' | 'map' | 'whatsOn'
  | 'books' | 'explore' | 'find'
  | 'payments' | 'transactions' | 'movements' | 'payroll' | 'accounts' | 'withdraw' | 'donate'
  | 'profile' | 'news' | 'settings' | 'identity' | 'lock' | 'tv' | 'tvs' | 'blocked' | 'leave'
  | 'helpCenter' | 'contact' | 'feedback' | 'about' | 'terms' | 'privacy' | 'trust' | 'program';

const R: Record<RoomKey, Room> = Object.fromEntries(([
  ['home', '/', 'home-outline'], ['studio', '/', 'aperture-outline'], ['photos', '/photos', 'images-outline'], ['events', '/events', 'ticket-outline'], ['bookings', '/events', 'calendar-outline'], ['money', '/wallet', 'wallet-outline'], ['wallet', '/wallet', 'wallet-outline'], ['letters', '/inbox', 'chatbubble-outline', 'letters'], ['you', '/more', 'person-outline'],
  ['requests', '/bookings?tab=opportunities', 'hand-right-outline', 'requests'], ['calendar', '/calendar', 'calendar-outline'], ['clients', '/clients', 'people-outline'], ['packages', '/packages', 'pricetag-outline'], ['availability', '/availability', 'time-outline'], ['area', '/service-area', 'location-outline'], ['sell', '/content-albums', 'bag-handle-outline'], ['team', '/collaborate', 'people-circle-outline'], ['invite', '/referral-milestones', 'gift-outline'], ['figures', '/analytics', 'stats-chart-outline'], ['hosted', '/host', 'radio-outline'], ['streams', '/streams', 'videocam-outline'],
  ['photographers', '/photographers', 'camera-outline'], ['post', '/event/hybrid-wizard', 'megaphone-outline'], ['map', '/map', 'map-outline'], ['whatsOn', '/explore-events', 'play-circle-outline'],
  ['books', '/photobooks', 'book-outline'], ['explore', '/explore', 'compass-outline'], ['find', '/find-my-photos', 'scan-outline'],
  ['payments', '/payments', 'receipt-outline'], ['transactions', '/transactions', 'swap-horizontal-outline'], ['movements', '/wallet/movements', 'list-outline'], ['payroll', '/payroll', 'document-text-outline'], ['accounts', '/payment-accounts', 'card-outline'], ['withdraw', '/withdraw', 'arrow-up-circle-outline'], ['donate', '/donations', 'heart-outline'],
  ['profile', '/profile', 'person-circle-outline'], ['news', '/notifications', 'notifications-outline', 'news'], ['settings', '/preferences', 'options-outline'], ['identity', '/kyc', 'shield-checkmark-outline'], ['lock', '/two-factor', 'lock-closed-outline'], ['tv', '/connect-to-tv', 'tv-outline'], ['tvs', '/tv-devices', 'hardware-chip-outline'], ['blocked', '/blocked-accounts', 'ban-outline'], ['leave', '/delete-account', 'trash-outline'],
  ['helpCenter', '/help-center', 'help-buoy-outline'], ['contact', '/contact_us', 'mail-outline'], ['feedback', '/feedback', 'chatbox-ellipses-outline'], ['about', '/about', 'information-circle-outline'], ['terms', '/terms-of-service', 'reader-outline'], ['privacy', '/privacy-policy', 'document-lock-outline'], ['trust', '/trust-safety', 'ribbon-outline'], ['program', '/referral-program', 'megaphone-outline'],
] as [RoomKey, string, Icon, Count?][]).map(([key, href, icon, count]) => [key, { key, href, icon, count }])) as Record<RoomKey, Room>;

type Four = [Room, Room, Room, Room];
type Place = { bar: Four; act: Act; groups: Group[] };
const rooms = (...keys: RoomKey[]): Room[] => keys.map((k) => R[k]);
const HELP: Group = { key: 'help', rooms: rooms('helpCenter', 'contact', 'feedback', 'about', 'trust', 'terms', 'privacy') };
const ACCOUNT: RoomKey[] = ['news', 'settings', 'identity', 'lock', 'tv', 'tvs', 'blocked', 'leave'];

const PHOTOGRAPHER: Place = {
  bar: rooms('studio', 'bookings', 'money', 'you') as Four,
  act: { key: 'addPhotos', href: '/album/new', icon: 'add' },
  groups: [
    { key: 'work', rooms: rooms('requests', 'calendar', 'clients', 'packages', 'sell', 'books', 'team', 'availability', 'area', 'figures') },
    { key: 'plan', rooms: rooms('hosted', 'streams', 'whatsOn', 'explore', 'find') },
    { key: 'money', rooms: rooms('withdraw', 'transactions', 'movements', 'payroll', 'accounts', 'invite', 'donate') },
    { key: 'account', rooms: rooms(...ACCOUNT) }, { ...HELP, rooms: [...HELP.rooms, R.program] },
  ],
};
const CLIENT: Place = {
  bar: rooms('home', 'photos', 'events', 'you') as Four,
  act: { key: 'findMe', href: '/find-my-photos', icon: 'scan' },
  groups: [
    { key: 'plan', rooms: rooms('photographers', 'post', 'map', 'hosted', 'streams', 'whatsOn', 'calendar') },
    { key: 'kept', rooms: rooms('books', 'explore') },
    { key: 'money', rooms: rooms('payments', 'wallet', 'withdraw', 'movements', 'accounts', 'figures', 'donate') },
    { key: 'account', rooms: rooms(...ACCOUNT) }, HELP,
  ],
};
const ORGANIZER: Place = {
  bar: rooms('home', 'events', 'money', 'you') as Four,
  act: { key: 'goLive', href: '/host', icon: 'radio', red: true },
  groups: [
    { key: 'plan', rooms: rooms('photographers', 'post', 'map', 'calendar', 'streams', 'whatsOn') },
    { key: 'kept', rooms: rooms('photos', 'books', 'explore', 'find') },
    { key: 'money', rooms: rooms('payments', 'withdraw', 'movements', 'accounts', 'figures', 'donate') },
    { key: 'account', rooms: rooms(...ACCOUNT) }, HELP,
  ],
};

/** A role we do not know sees what a client sees. The server decides what it may do. */
export function placeOf(role: Role | undefined, workspace?: { shared: boolean; collaborator: boolean }): Place {
  const p = role === 'Photographer' ? PHOTOGRAPHER : role === 'Coordinator' ? ORGANIZER : CLIENT;
  if (!workspace?.shared) return p;
  const open = (r: Room) => !isBlockedInSharedWorkspace(r.href.split('?')[0], workspace.collaborator);
  // Without money in the dial the letters take its place: they are what a helper needs next.
  const bar = p.bar.map((r) => (open(r) ? r : R.letters)) as Four;
  return { ...p, bar, groups: p.groups.map((g) => ({ ...g, rooms: g.rooms.filter(open) })).filter((g) => g.rooms.length) };
}

/** Every room somebody can go to, once, in the order they see them. */
export function allRooms(p: Place): Room[] {
  const seen = new Set<string>();
  return [...p.bar, R.letters, R.profile, ...p.groups.flatMap((g) => g.rooms)].filter((r) => !seen.has(r.href) && !!seen.add(r.href));
}

/** Which of the four words in the dial the brackets stand around: the room itself, or the one its pages belong to. */
export function roomAt(p: Place, path: string): RoomKey | null {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/', hit = p.bar.find((r) => r.href === clean);
  if (hit) return hit.key;
  if (clean === '/profile') return 'you';
  return null;
}

/** How large a name can be written beside the photo, so that its longest word never breaks, on any phone and with any size of letters. */
export const penSize = (name: string, width: number, fontScale = 1): number => Math.min(38, (width - 170) / (Math.max(4, ...name.split(' ').slice(0, 2).map((x) => x.length)) * 0.78 * Math.min(1.6, Math.max(1, fontScale || 1))));

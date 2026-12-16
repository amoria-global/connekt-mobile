/**
 * Whether digital goods can be purchased inside the app.
 *
 * DECISION (owner, 2026-11-28, confirmed 2026-12-16): digital purchases are ON in
 * the app, store builds included. Photo and album purchases, stream tickets,
 * archive unlock, photobook extras, pay-on-TV and gifts all use the in-app
 * XentriPay and PawaPay checkout. Every statement elsewhere in the repo (docs,
 * store answers, comments) must match this. Flip the flag in `app.json` and every
 * one of them has to change with it.
 *
 * The store-billing risk is known and accepted, not absent:
 *
 *  - Google Play requires its own billing for digital content consumed in the
 *    app and restricts steering to other payment methods; Apple's guideline 3.1.1
 *    says the same. Either store can ask us to change this or refuse an update.
 *  - Connekyt cannot use either store's billing: Play merchant registration is
 *    not supported in Rwanda, so the account cannot sell in-app products or
 *    receive payouts, and Apple's paid applications agreement has its own banking
 *    requirements for the same money.
 *  - Every price here is dynamic (photographers set per-album prices, organisers
 *    set per-event stream fees, gifts are free-form amounts, and GeoPriceResolver
 *    overrides prices per country), while both stores only support pre-declared
 *    products at fixed prices.
 *  - The money isn't ours to take a cut of: photographers already receive 70% of
 *    a photo sale and creators 100% of a tip.
 *
 * Because the store answers are part of the decision, the Play Console "digital
 * goods" answer, the App Review notes and the listing say that the app sells
 * digital goods through local mobile money (see docs/PLAY_CONSOLE_ANSWERS.md and
 * docs/STORE_LISTING.md). Never let those say otherwise.
 *
 * Always allowed, whatever the flag: photographer bookings (a real-world
 * service) and donations. Users keep full access to content they already bought;
 * free albums, free streams, unlock codes, invite tokens and group codes are
 * unaffected.
 *
 * If the merchant entity ever moves to a country both stores support, revisit
 * the whole model. A flag alone won't make the pricing or the revenue splits
 * compatible with store billing.
 *
 * What the flag does when it is false (web is always true): paid prices and buy
 * buttons are absent, with no copy telling the user where else to buy. That
 * branch is kept so the app can be switched back without a rewrite.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// A `NODE_ENV !== 'test'` clause used to sit here; it made this true in every shipped build and only false under
// jest, so the value never reflected a decision. It is now an explicit switch.
//
// Owner decision 2026-11-28: on in the app. Two switches, either one turns it on: the build-time env var, and
// `expo.extra.digitalPurchases` in app.json, which travels inside every published update's manifest and is read at
// runtime. The second exists because the env var is inlined by the bundler and a published update came out with it
// compiled to false (the phone showed "buying off" while a local export had it on), so it cannot be the only switch.
const extraSwitch =
  (Constants.expoConfig?.extra as { digitalPurchases?: boolean } | undefined)?.digitalPurchases === true;
export const digitalPurchasesEnabled =
  Platform.OS === 'web' || process.env.EXPO_PUBLIC_ENABLE_DIGITAL_PURCHASES === 'true' || extraSwitch;

/**
 * Live-stream gifts are on in every build, native included. This is the owner's
 * explicit decision (2026-10-12), reversing the native-off gate for gifts only:
 * viewers expect to gift a creator mid-stream and web already allows it. Hosts
 * never see the gift button (the studio has none).
 *
 * The store-billing risk described above still applies to gifts on a store
 * binary (Apple 3.1.1, Google Play billing) and is accepted knowingly. Every
 * other digital good stays behind digitalPurchasesEnabled.
 */
export const giftsEnabled = true;

/**
 * Payment-declaration types that pay for DIGITAL goods (stream access, tips,
 * gifts, archive/photo/album/photobook purchases). Only BOOKING (a real-world
 * photography service) is exempt. The generic "pay a pending declaration"
 * screens list every type, so they must not offer to complete a digital one in
 * the app: that would route an in-app digital purchase through the web
 * checkout, sidestepping store billing. Mirrors the server-side guard in
 * PaymentHandoffController.
 */
const DIGITAL_DECLARATION_TYPES = new Set([
  'STREAMING',
  'TIP',
  'GIFT',
  'ARCHIVE',
  'ALBUM_SALE',
  'FACE_RECOGNITION',
  'PHOTOBOOK_EXTRAS',
]);

export function isDigitalDeclaration(paymentType?: string | null): boolean {
  return !!paymentType && DIGITAL_DECLARATION_TYPES.has(paymentType.toUpperCase());
}

/**
 * Whether this declaration may be paid from the generic pending-payment UI.
 *
 * Mirrors PaymentHandoffController: the declaration handoff only carries a
 * booking or the extra-photos add-on and refuses every digital type
 * ("This payment can't be completed here."). It must not follow
 * digitalPurchasesEnabled, which is true on release builds: a pay button the
 * server always refuses is a dead end. An unclassified type is left to the
 * server, so a legitimate payment is never silently blocked.
 */
export function canPayDeclarationHere(paymentType?: string | null): boolean {
  const t = paymentType?.toUpperCase();
  if (t === 'PHOTOBOOK_EXTRAS') return true;
  return !isDigitalDeclaration(t) && t !== 'DONATION';
}

/**
 * Whether an unsettled declaration is something the signed-in user OWES.
 *
 * A pending STREAMING/GIFT/FACE_RECOGNITION declaration is a viewer's ticket or
 * purchase attempt that was never completed. It is not a bill: production held
 * 90 of those against one open booking, so summing them produced a "$132,642 in
 * pending payments, complete them to avoid cancellations" banner for money
 * nobody owed. Only the types the handoff accepts count as owed.
 */
export function isOwedObligation(paymentType?: string | null): boolean {
  return canPayDeclarationHere(paymentType);
}

/**
 * Whether a PRICE for digital content may be shown.
 *
 * Hiding the buy button but leaving the price is the half-measure both stores
 * see straight through: the price is part of the purchase surface, and a
 * figure the user cannot act on is also just bad UX. Seen live on a release
 * build before this existed, browse-photos showed "$2.03" on every photo with
 * no way to buy one.
 *
 * Free stays visible. "Free" is information about what the app can do, not an
 * invitation to pay, and hiding it would make free events look paywalled.
 */
export function canShowDigitalPrice(isFree: boolean): boolean {
  return isFree || digitalPurchasesEnabled;
}

/**
 * Whether an event is a physical, in-person event.
 *
 * Both stores exempt tickets and services consumed OUTSIDE the app from their
 * billing rules (Apple 3.1.3(e), Google's physical goods and services
 * carve-out). A ticket to a real venue event is that: the live stream is one
 * way to attend, not the product. A stream-only event has no such venue, so it
 * is digital content and stays gated.
 *
 * Deliberately conservative: no usable venue, or a venue that reads as online,
 * means NOT in-person. Unknown never unlocks a purchase.
 */
const ONLINE_VENUE = /\b(online|virtual|livestream|live stream|stream|zoom|meet|teams|webinar|remote|web|tbd|n\/a|none)\b/i;
type VenueLike = { location?: string | null; attendanceMode?: string | null } | null;
export function isInPersonEvent(event?: VenueLike): boolean {
  // The organizer's attestation (or the server's derivation of it) wins.
  const mode = event?.attendanceMode;
  if (mode === 'STREAM_ONLY') return false;
  if (mode === 'IN_PERSON' || mode === 'HYBRID') return true;
  const loc = event?.location?.trim();
  if (!loc || loc.length < 3) return false;
  return !ONLINE_VENUE.test(loc);
}
/**
 * Whether a stream/event TICKET may be bought in the app: always on web, and
 * on native only for in-person events (see isInPersonEvent). Every other
 * digital good is still governed by digitalPurchasesEnabled alone.
 */
export function canBuyEventTicket(event?: VenueLike): boolean {
  return digitalPurchasesEnabled || isInPersonEvent(event);
}

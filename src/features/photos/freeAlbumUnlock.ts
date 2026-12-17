/**
 * Unlocking an archived FREE album by paying the archive fee (ALB-04), the same two public calls the web page uses
 * (`knockout/lib/APIs/public/free-album-unlock`). A viewer has no account, so both are keyed by the album's code or public
 * link token. The price is never sent: the server charges the configured archive fee, and the quote only tells the screen
 * what to show. Like the other native starts, it sends no country and no redirect url, so the gateway route does not change.
 */
import { api } from '@/api/client';
import { routingFields, type InitiatedHandoff, type Routing } from '@/features/payments/nativeCheckout';

export type FreeAlbumUnlockQuote = { fee: number; currency: string };

type QuoteEnvelope = { action?: number; data?: { fee?: unknown; currency?: unknown } | null };
type StartEnvelope = {
  action?: number;
  message?: string;
  code?: string;
  data?: { refid?: unknown; paymentUrl?: unknown } | null;
};

/**
 * What it costs to open this archived album again, or null when the album cannot be unlocked (a wrong code, an album
 * that is not archived, no fee configured, too many tries). Null shows no card, so a wrong code reveals nothing extra.
 */
export async function getFreeAlbumUnlockQuote(code: string): Promise<FreeAlbumUnlockQuote | null> {
  const trimmed = code.trim();
  if (!trimmed) return null;
  try {
    const res = await api.post<QuoteEnvelope>('/public/albums/free/unlock-quote', { code: trimmed }, { skipAuth: true });
    const fee = Number(res?.data?.fee);
    const currency = res?.data?.currency;
    if (res?.action !== 1 || !(fee > 0) || typeof currency !== 'string' || !currency) return null;
    return { fee, currency };
  } catch {
    // Not offering the card is the safe answer to any refusal or a dropped connection: the viewer keeps the plain
    // "This album is archived." line and can try again by pressing Access.
    return null;
  }
}

export async function startFreeAlbumUnlock(
  code: string,
  input: ({ card: true } | { card: false; phone: string; telecomProvider: string }) & Routing,
): Promise<InitiatedHandoff> {
  const body = input.card
    ? { code: code.trim(), paymentMethod: 'CARD', ...routingFields(input) }
    : {
        code: code.trim(),
        paymentMethod: 'MOBILE_MONEY',
        phone: input.phone,
        telecomProvider: input.telecomProvider,
        ...routingFields({ country: input.country }),
      };
  const res = await api.post<StartEnvelope>('/public/albums/free/unlock-payment', body, { skipAuth: true });
  const refid = res?.data?.refid;
  if (res?.action !== 1 || typeof refid !== 'string' || !refid) {
    // Keep the whole answer: its code (AMBIGUOUS, IN_PROGRESS) says whether a prompt may already be on the phone.
    throw { status: 400, message: res?.message || 'Could not start the payment.', body: (res ?? {}) as Record<string, unknown> };
  }
  const url = res.data?.paymentUrl;
  return { refid, paymentUrl: typeof url === 'string' && url ? url : undefined };
}

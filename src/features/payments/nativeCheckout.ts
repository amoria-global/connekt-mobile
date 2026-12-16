/**
 * In-app checkout for the JWT-gated payments (a booking's outstanding balance,
 * the archive unlock fee).
 *
 * Same server contract the connekyt.com receiver (complete-payment.tsx) uses,
 * so gateway routing is unchanged:
 *   POST /payments/handoff                      mint a token (no amount sent)
 *   POST /public/payments/handoff/{token}/initiate
 *   GET  /public/payments/xentripay/status/{refid}   (public: see PAYMENTS.md)
 *
 * The amount is derived by the server from the declaration or the archive
 * fee setting. Nothing here ever names a price.
 */
import { api } from '@/api/client';
import { getPublicPaymentStatus } from '@/features/photos/api';
import type { HandoffType } from './webCheckout';

type Raw = Record<string, unknown>;
type Envelope = { action?: number; message?: string; data?: Raw };

/**
 * The link the backend is allowed to send a card buyer back to (RedirectUrlPolicy, exact match). The in-app browser
 * closes when it is reached. It carries no data, so a custom scheme is safe here.
 */
export const PAYMENT_RETURN_LINK = 'connekt://payment-callback';

/** What a start adds so the gateway route follows the buyer's choice: their country, and where a card returns to. */
export type Routing = { country?: string; redirectUrl?: string };

/**
 * The routing fields to put on a start request. The country is sent only as two letters (the sheet's own ISO code),
 * and the redirect only when it is exactly the app return link, so a bad value can never reach the server. Absent
 * fields are omitted, never sent as null.
 */
export function routingFields(input: Routing): Routing {
  const out: Routing = {};
  const c = typeof input.country === 'string' ? input.country.trim().toUpperCase() : '';
  if (/^[A-Z]{2}$/.test(c)) out.country = c;
  if (input.redirectUrl === PAYMENT_RETURN_LINK) out.redirectUrl = PAYMENT_RETURN_LINK;
  return out;
}

export type HandoffRef = { type: HandoffType; declarationId?: string; eventId?: string };

export type InitiatedHandoff = { refid: string; paymentUrl?: string };

/** Mint a short-lived handoff token. Throws { status, message } on refusal. */
export async function mintHandoffToken(ref: HandoffRef): Promise<string> {
  const res = await api.post<Envelope>('/payments/handoff', {
    type: ref.type,
    declarationId: ref.declarationId,
    eventId: ref.eventId,
  });
  const token = res?.data?.token;
  if (res?.action !== 1 || typeof token !== 'string' || !token) {
    throw { status: 400, message: res?.message || 'Could not prepare the payment.' };
  }
  return token;
}

/**
 * Start the charge. Card sends no phone; mobile money sends the E.164 digits and
 * the provider id. It also sends the country the buyer chose on the sheet and,
 * for a card, the app return link (MNY-23), so the route follows the buyer's
 * choice and the in-app browser can close. Both are omitted when not given.
 */
export async function initiateHandoffPayment(
  token: string,
  input: ({ card: true } | { card: false; phone: string; telecomProvider: string }) & Routing,
): Promise<InitiatedHandoff> {
  const body = input.card
    ? { paymentMethod: 'CARD', ...routingFields(input) }
    : {
        paymentMethod: 'MOBILE_MONEY',
        phone: input.phone,
        telecomProvider: input.telecomProvider,
        ...routingFields({ country: input.country }),
      };
  const res = await api.post<Envelope>(`/public/payments/handoff/${encodeURIComponent(token)}/initiate`, body, {
    skipAuth: true,
  });
  const refid = res?.data?.refid;
  if (res?.action !== 1 || typeof refid !== 'string' || !refid) {
    // Keep the whole answer: its code (AMBIGUOUS, IN_PROGRESS) says whether a prompt may already be on the phone.
    throw { status: 400, message: res?.message || 'Could not start the payment.', body: (res ?? {}) as Record<string, unknown> };
  }
  const url = res.data?.paymentUrl;
  return { refid, paymentUrl: typeof url === 'string' && url ? url : undefined };
}

export type PollOutcome = 'success' | 'failed' | 'unknown';

export const POLL_INTERVAL_MS = 2000;
export const POLL_MAX_ATTEMPTS = 150;
/** Card sessions report FAILED before the buyer types a card number. */
export const CARD_FAILED_GRACE_MS = 180_000;

/**
 * Decide what one status read means. `failed` during a card grace window is
 * still `pending`. Pure so the rule is pinned by a test.
 */
export function interpretStatus(
  status: 'success' | 'failed' | 'pending',
  elapsedMs: number,
  card: boolean,
): 'success' | 'failed' | 'pending' {
  if (status === 'failed' && card && elapsedMs < CARD_FAILED_GRACE_MS) return 'pending';
  return status;
}

export type StatusRead = () => Promise<'success' | 'failed' | 'pending'>;

/**
 * Poll `read` until a terminal state. Resolves `unknown` (never `failed`) when
 * the budget runs out or reads keep erroring: the charge may have landed, so
 * the caller must NOT offer a retry, only tell the buyer to check their phone
 * or their payments. Returns a cancel function alongside the promise.
 *
 * Shared by every in-app checkout so the rule lives in one place. Each screen
 * supplies its own status read (the public xentripay endpoint, or the
 * anonymous-viewer one that also unlocks access on success).
 */
export function pollStatus(
  read: StatusRead,
  card: boolean,
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): { done: Promise<PollOutcome>; cancel: () => void } {
  let cancelled = false;
  const done = (async (): Promise<PollOutcome> => {
    for (let i = 0; i < POLL_MAX_ATTEMPTS; i++) {
      if (cancelled) return 'unknown';
      await sleep(POLL_INTERVAL_MS);
      if (cancelled) return 'unknown';
      try {
        const s = interpretStatus(await read(), (i + 1) * POLL_INTERVAL_MS, card);
        if (s !== 'pending') return s;
      } catch {
        /* a failed read is not a failed payment: keep polling */
      }
    }
    return 'unknown';
  })();
  return { done, cancel: () => { cancelled = true; } };
}

export function pollHandoff(
  refid: string,
  card: boolean,
  sleep?: (ms: number) => Promise<void>,
): { done: Promise<PollOutcome>; cancel: () => void } {
  return pollStatus(() => getPublicPaymentStatus(refid), card, sleep);
}

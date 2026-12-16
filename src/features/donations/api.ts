/**
 * Donations — mirrors the web.
 * - GET  /donation-tiers  (public)         → preset amounts
 * - GET  /donations       (auth, paged)    → my donation history
 * - POST /donations?amount=&currencyId=&message=  → record a donation
 */
import { api } from '@/api/client';
import { currencyIdFor } from '@/features/reference/api';
import type { ApiEnvelope, ID } from '@/types';

export type DonationTier = { amount: number; currency?: string };

export type Donation = {
  id: ID;
  amount?: number;
  currency?: string;
  message?: string;
  createdAt?: string;
};

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const num = (v: unknown) => (typeof v === 'number' && !Number.isNaN(v) ? v : undefined);

function pageContent(data: unknown): Raw[] {
  if (Array.isArray(data)) return data as Raw[];
  const c = (data as { content?: unknown })?.content;
  return Array.isArray(c) ? (c as Raw[]) : [];
}

export async function getDonationTiers(currency?: string): Promise<DonationTier[]> {
  // Web parity: PublicRemoteController@GetMapping("/donation-tiers")
  // lives under @RequestMapping("/api/remote/public"), so the real
  // path is /public/donation-tiers. Accepts ?currency=USD/KES/RWF.
  const query = currency ? `?currency=${encodeURIComponent(currency)}` : '';
  const res = await api.get<ApiEnvelope<Raw> & Raw>(`/public/donation-tiers${query}`, {
    skipAuth: true,
  });
  const d = (res?.data ?? res ?? {}) as Raw;
  const tiers = Array.isArray(d.tiers) ? (d.tiers as Raw[]) : [];
  return tiers
    .map((t) => ({ amount: num(t.amount) ?? 0, currency: str(t.currency) }))
    .filter((t) => t.amount > 0);
}

export async function listDonations(): Promise<Donation[]> {
  const res = await api.get<ApiEnvelope<unknown>>('/donations?page=0&size=20');
  return pageContent(res?.data)
    .map((r) => ({
      id: String(r.id ?? ''),
      amount: num(r.amount),
      currency: str(r.currencyCode) ?? str(r.currency) ?? str(r.currencySymbol),
      message: str(r.message),
      createdAt: str(r.createdAt) ?? str(r.date),
    }))
    .filter((d) => d.id);
}

/**
 * Step 1 of the authenticated donation flow: record the donation row.
 * Returns the donation id which is used by `initiateAuthenticatedDonationPayment`
 * to actually take payment. The previous `Promise<void>` shape hid that
 * step 2 was missing — the screen showed "Thank you!" while never
 * charging anything.
 */
export type DonationCreated = {
  id: ID;
  amount?: number;
  status?: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function donate(input: {
  amount: number;
  currencyId?: string;
  currencyCode?: string;
  message?: string;
  paymentMethod?: 'MOBILE_MONEY' | 'CARD';
  eventId?: string;
  idempotencyKey?: string;
}): Promise<DonationCreated> {
  const effectiveCurrencyId = await currencyIdFor(input.currencyId || input.currencyCode);
  const code =
    input.currencyCode ||
    (input.currencyId && !UUID_REGEX.test(input.currencyId) ? input.currencyId : undefined);
  const qs = new URLSearchParams({ amount: String(input.amount) });
  qs.set('currencyId', effectiveCurrencyId);
  if (code) qs.set('currencyCode', code.toUpperCase());
  if (input.message?.trim()) qs.append('message', input.message.trim());
  if (input.paymentMethod) qs.append('paymentMethod', input.paymentMethod);
  if (input.eventId) qs.append('eventId', input.eventId);
  const res = await api.post<ApiEnvelope<Raw>>(`/donations?${qs.toString()}`, undefined, {
    headers: { 'Idempotency-Key': input.idempotencyKey || newIdempotencyKey() },
  });
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not submit your donation.' };
  }
  const d = (res?.data ?? {}) as Raw;
  return { id: String(d.id ?? ''), amount: num(d.amount), status: str(d.status) };
}

/**
 * Public donation creation (no auth, web parity:
 * POST /public/donations?amount=&currencyId=&currencyCode=&donorName=&donorEmail=&message=&paymentMethod=&eventId=).
 * Returns the donation row used by `initiateXentriPayDonation` to take payment.
 */
export type PublicDonationInput = {
  amount: number;
  currencyId?: string;
  currencyCode?: string;
  donorName?: string;
  donorEmail?: string;
  message?: string;
  paymentMethod?: string;
  eventId?: string;
  /** Replay handle: a deliberate retry of the same submit passes the same key and gets the first donation back. */
  idempotencyKey?: string;
};

export type PublicDonationCreated = {
  id: ID;
  amount?: number;
  status?: string;
};

/** One key per submit. The server replays the first pending donation for a repeated key, so a retry cannot leave a second row. */
export function newIdempotencyKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export async function createPublicDonation(
  input: PublicDonationInput,
): Promise<PublicDonationCreated> {
  const effectiveCurrencyId = await currencyIdFor(input.currencyId || input.currencyCode);
  const code =
    input.currencyCode ||
    (input.currencyId && !UUID_REGEX.test(input.currencyId) ? input.currencyId : undefined);
  const qs = new URLSearchParams({ amount: String(input.amount) });
  qs.set('currencyId', effectiveCurrencyId);
  if (code) qs.set('currencyCode', code.toUpperCase());
  if (input.donorName?.trim()) qs.set('donorName', input.donorName.trim());
  if (input.donorEmail?.trim()) qs.set('donorEmail', input.donorEmail.trim());
  if (input.message?.trim()) qs.set('message', input.message.trim());
  if (input.paymentMethod) qs.set('paymentMethod', input.paymentMethod);
  if (input.eventId) qs.set('eventId', input.eventId);

  const res = await api.post<ApiEnvelope<Raw>>(
    `/public/donations?${qs.toString()}`,
    undefined,
    { skipAuth: true, headers: { 'Idempotency-Key': input.idempotencyKey || newIdempotencyKey() } },
  );
  if (res?.action !== 1) {
    throw { status: 400, message: res?.message || 'Could not submit your donation.' };
  }
  const d = (res?.data ?? {}) as Raw;
  return { id: String(d.id ?? ''), amount: num(d.amount), status: str(d.status) };
}

export type InitiatePublicDonationPayload = {
  donationId: string;
  phone: string;
  paymentMethod: 'MOBILE_MONEY' | 'CARD';
  telecomProvider?: string;
  country?: string;
  redirectUrl?: string;
};

export type InitiatePublicDonationResult = {
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  refid?: string;
  paymentUrl?: string;
  message?: string;
};

/**
 * Initiates Mobile Money or Card payment for a public donation.
 * Web parity: PublicXentriPayController#initiateDonation
 */
export async function initiatePublicDonationPayment(
  payload: InitiatePublicDonationPayload,
): Promise<InitiatePublicDonationResult> {
  const res = await api.post<ApiEnvelope<Raw> & Raw>(
    '/public/payments/xentripay/initiate-donation',
    payload,
    { skipAuth: true },
  );
  const top = (res ?? {}) as Raw;
  // HTTP 200 or 202 with action 0 is a refusal, and its code says whether a prompt may already be on the phone
  // (AMBIGUOUS, IN_PROGRESS). Never read it as a pending payment with no reference.
  if (top.action === 0) {
    throw { status: 400, message: str(top.message) ?? 'Donation payment initiation failed.', body: top };
  }
  const d = (top.data ?? top) as Raw;
  return {
    status: (str(top.status) ?? str(d.status) ?? 'PENDING') as InitiatePublicDonationResult['status'],
    refid: str(top.refid) ?? str(d.refid),
    paymentUrl: str(top.paymentUrl) ?? str(d.paymentUrl) ?? str(d.redirectUrl),
    message: str(top.message) ?? str(d.message),
  };
}

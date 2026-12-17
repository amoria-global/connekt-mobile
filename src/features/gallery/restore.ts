/**
 * Restoring an archived standalone (paid or free) album. The server sets the price; nothing about the amount is sent.
 * Owner only. The route is the one the web dashboard pays through (`/photographer/albums/{id}/restore-payment`), so a
 * restore started here and one started there are the same payment. It forwards the buyer's chosen country and, for a
 * card, the app return link (MNY-23).
 */
import { api } from '@/api/client';
import { routingFields, type InitiatedHandoff, type Routing } from '@/features/payments/nativeCheckout';

type Envelope = {
  action?: number;
  message?: string;
  code?: string;
  data?: { refid?: unknown; paymentUrl?: unknown } | null;
};

export async function startGalleryRestore(
  albumId: string,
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
  const res = await api.post<Envelope>(`/photographer/albums/${encodeURIComponent(albumId)}/restore-payment`, body);
  const refid = res?.data?.refid;
  if (res?.action !== 1 || typeof refid !== 'string' || !refid) {
    // Keep the whole answer: its code (AMBIGUOUS, IN_PROGRESS) says whether a prompt may already be on the phone.
    throw { status: 400, message: res?.message || 'Could not start the restore payment.', body: (res ?? {}) as Record<string, unknown> };
  }
  const url = res.data?.paymentUrl;
  return { refid, paymentUrl: typeof url === 'string' && url ? url : undefined };
}

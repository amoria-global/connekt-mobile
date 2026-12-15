import { readFileSync } from 'fs';
import path from 'path';

import { api } from '@/api/client';
import { initiatePublicDonationPayment } from '@/features/donations/api';
import { initiateMultiAlbumPurchase } from '@/features/photos/api';
import { initiateAnonymousPayment } from '@/features/streams/api';
import { initiateHandoffPayment } from './nativeCheckout';
import { startOutcomeUnknown } from './startOutcome';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));
const post = api.post as jest.Mock;

/**
 * A payment start that comes back as "we do not know" (HTTP 200 or 202 with action 0 and code AMBIGUOUS) used to be
 * read as a pending payment with no reference, and every checkout sent a thrown error back to the form with a Pay
 * button. Now each start throws a refusal that carries the backend's code, and each checkout asks the classifier.
 */
const ambiguous = { action: 0, code: 'AMBIGUOUS', errorCode: 'AMBIGUOUS', message: 'We could not confirm whether the payment prompt was sent.' };
const refused = { action: 0, message: 'That phone number is not valid.' };

async function thrownBy(call: () => Promise<unknown>): Promise<unknown> {
  try { await call(); } catch (e) { return e; }
  throw new Error('expected the start to throw');
}

const starts: Array<[string, () => Promise<unknown>]> = [
  ['donation', () => initiatePublicDonationPayment({ donationId: 'd1', phone: '250788000000', paymentMethod: 'MOBILE_MONEY', telecomProvider: 'MTN', country: 'RW' })],
  ['stream access', () => initiateAnonymousPayment('e1', { viewerId: 'v1', phone: '250788000000', paymentMethod: 'MOBILE_MONEY', telecomProvider: 'MTN', currencyId: 'RWF' } as never)],
  ['photo purchase', () => initiateMultiAlbumPurchase({ items: [], paymentMethod: 'MOBILE_MONEY', phone: '250788000000', telecomProvider: 'MTN', country: 'RW' })],
  ['handoff', () => initiateHandoffPayment('tok', { card: false, phone: '250788000000', telecomProvider: 'MTN' })],
];

describe.each(starts)('%s start', (_name, start) => {
  beforeEach(() => post.mockReset());

  it('throws, and the throw is an unknown outcome, when the backend could not confirm the start', async () => {
    post.mockResolvedValue(ambiguous);
    expect(startOutcomeUnknown(await thrownBy(start))).toBe(true);
  });

  it('throws a definite refusal that brings the form back when the backend refused', async () => {
    post.mockResolvedValue(refused);
    expect(startOutcomeUnknown(await thrownBy(start))).toBe(false);
  });
});

describe('every checkout asks the classifier before it brings the form back', () => {
  const read = (f: string) => readFileSync(path.join(__dirname, '../../..', f), 'utf8').replace(/\r\n/g, '\n');

  it('the shared sheet sends an unknown start to the unknown stage, before the form', () => {
    const src = read('src/features/payments/CheckoutSheet.tsx');
    expect(src).toMatch(/if \(startOutcomeUnknown\(e\)\) \{\s*setStage\('unknown'\);\s*return;\s*\}[\s\S]{0,200}?setStage\('form'\)/);
  });

  it('the donation screen sends it to unconfirmed, only once the start was sent', () => {
    const src = read('src/app/(public)/donate.tsx');
    expect(src).toMatch(/paymentStarted && startOutcomeUnknown\(e\)\) \{\s*setStage\('unconfirmed'\)/);
  });

  it('the stream payment screen sends it to unconfirmed', () => {
    const src = read('src/app/(public)/events/pay.tsx');
    expect(src).toMatch(/if \(startOutcomeUnknown\(e\)\) \{\s*setStage\('unconfirmed'\);\s*return;\s*\}/);
  });

  it('the photo checkout shows the not confirmed view, which has no Try Again', () => {
    const src = read('src/features/photos/PhotoCheckoutSheet.tsx');
    expect(src).toMatch(/paymentStarted && !gotRefid && startOutcomeUnknown\(err\)\) \{\s*setUnconfirmed\(true\)/);
    expect(src).toMatch(/\{unconfirmed \|\| alreadyOwned \? null : \(/);
  });
});

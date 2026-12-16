import {
  CARD_FAILED_GRACE_MS,
  initiateHandoffPayment,
  interpretStatus,
  PAYMENT_RETURN_LINK,
  pollHandoff,
  pollStatus,
  routingFields,
} from './nativeCheckout';

jest.mock('@/api/client', () => ({ api: { post: jest.fn(), get: jest.fn() } }));
jest.mock('@/features/photos/api', () => ({ getPublicPaymentStatus: jest.fn() }));
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getPublicPaymentStatus } = require('@/features/photos/api') as {
  getPublicPaymentStatus: jest.Mock;
};

const instant = () => Promise.resolve();

describe('interpretStatus', () => {
  it('ignores an early FAILED on a card, which the gateway reports before the card is typed', () => {
    expect(interpretStatus('failed', 1000, true)).toBe('pending');
    expect(interpretStatus('failed', CARD_FAILED_GRACE_MS, true)).toBe('failed');
  });
  it('trusts FAILED straight away for mobile money', () => {
    expect(interpretStatus('failed', 1000, false)).toBe('failed');
  });
  it('always passes success through', () => {
    expect(interpretStatus('success', 0, true)).toBe('success');
  });
});

describe('pollHandoff', () => {
  beforeEach(() => getPublicPaymentStatus.mockReset());

  it('resolves success once the gateway settles', async () => {
    getPublicPaymentStatus
      .mockResolvedValueOnce('pending')
      .mockResolvedValueOnce('success');
    await expect(pollHandoff('r1', false, instant).done).resolves.toBe('success');
  });

  it('keeps polling through a failed status read instead of calling it a failure', async () => {
    getPublicPaymentStatus
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce('success');
    await expect(pollHandoff('r1', false, instant).done).resolves.toBe('success');
  });

  it('resolves unknown, never failed, when it runs out of budget', async () => {
    // The charge may have landed. Calling this "failed" invites a second charge.
    getPublicPaymentStatus.mockResolvedValue('pending');
    await expect(pollHandoff('r1', false, instant).done).resolves.toBe('unknown');
  });

  it('resolves failed for a declined mobile money charge', async () => {
    getPublicPaymentStatus.mockResolvedValue('failed');
    await expect(pollHandoff('r1', false, instant).done).resolves.toBe('failed');
  });
});

describe('pollStatus', () => {
  it('works with any status read, e.g. the anonymous-viewer one', async () => {
    const read = jest
      .fn<Promise<'success' | 'failed' | 'pending'>, []>()
      .mockResolvedValueOnce('pending')
      .mockResolvedValueOnce('success');
    await expect(pollStatus(read, false, instant).done).resolves.toBe('success');
  });

  it('stops without calling the read again once cancelled', async () => {
    const read = jest.fn().mockResolvedValue('pending');
    const poll = pollStatus(read, false, instant);
    poll.cancel();
    await expect(poll.done).resolves.toBe('unknown');
    expect(read).not.toHaveBeenCalled();
  });
});

describe('routingFields (MNY-23)', () => {
  it('sends the chosen country as two capital letters, and nothing else odd', () => {
    expect(routingFields({ country: 'ke' })).toEqual({ country: 'KE' });
    expect(routingFields({ country: ' rw ' })).toEqual({ country: 'RW' });
    expect(routingFields({ country: '' })).toEqual({});
    expect(routingFields({ country: 'Rwanda' })).toEqual({});
    expect(routingFields({ country: 'R1' })).toEqual({});
    expect(routingFields({})).toEqual({});
  });
  it('sends only the app return link as a redirect, never another url', () => {
    expect(routingFields({ redirectUrl: PAYMENT_RETURN_LINK })).toEqual({ redirectUrl: 'connekt://payment-callback' });
    expect(routingFields({ redirectUrl: 'https://evil.example' })).toEqual({});
  });
});

describe('initiateHandoffPayment sends the buyer country and the return link (MNY-23)', () => {
  const { api } = require('@/api/client') as { api: { post: jest.Mock } };
  beforeEach(() => api.post.mockReset());
  it('card carries both', async () => {
    api.post.mockResolvedValue({ action: 1, data: { refid: 'R', paymentUrl: 'https://pay/x' } });
    await initiateHandoffPayment('tok', { card: true, country: 'KE', redirectUrl: PAYMENT_RETURN_LINK });
    expect(api.post.mock.calls[0][1]).toEqual({ paymentMethod: 'CARD', country: 'KE', redirectUrl: PAYMENT_RETURN_LINK });
  });
  it('mobile money carries the country but no redirect', async () => {
    api.post.mockResolvedValue({ action: 1, data: { refid: 'R' } });
    await initiateHandoffPayment('tok', { card: false, phone: '254712345678', telecomProvider: 'MPESA', country: 'KE' });
    expect(api.post.mock.calls[0][1]).toEqual({ paymentMethod: 'MOBILE_MONEY', phone: '254712345678', telecomProvider: 'MPESA', country: 'KE' });
  });
  it('sends neither when the sheet had none, so nothing changes for old callers', async () => {
    api.post.mockResolvedValue({ action: 1, data: { refid: 'R' } });
    await initiateHandoffPayment('tok', { card: true });
    expect(api.post.mock.calls[0][1]).toEqual({ paymentMethod: 'CARD' });
  });
});

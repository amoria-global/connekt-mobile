import { startOutcomeUnknown } from './startOutcome';

/**
 * A payment start that threw is either refused (the buyer fixes something and tries again) or unknown (a prompt may
 * already be on the phone, so no retry). The old sheets treated every throw as a refusal.
 */
describe('startOutcomeUnknown', () => {
  it('treats no answer and our own timeout as unknown', () => {
    expect(startOutcomeUnknown({ status: 0, message: 'The network connection was lost.' })).toBe(true);
    expect(startOutcomeUnknown({ status: 408, message: 'Request timed out.' })).toBe(true);
  });

  it('treats the backend saying it does not know as unknown, however it arrives', () => {
    expect(startOutcomeUnknown({ status: 202, message: 'x' })).toBe(true);
    expect(startOutcomeUnknown({ status: 400, message: 'x', body: { code: 'AMBIGUOUS' } })).toBe(true);
    expect(startOutcomeUnknown({ status: 400, message: 'x', body: { errorCode: 'IN_PROGRESS' } })).toBe(true);
  });

  it('treats a server error as unknown, but not the region price refusal', () => {
    for (const status of [500, 502, 504]) expect(startOutcomeUnknown({ status, message: 'x' })).toBe(true);
    expect(startOutcomeUnknown({ status: 503, message: 'Prices are not available for your region right now.' })).toBe(false);
  });

  it('treats an answer that could not be read as unknown', () => {
    expect(startOutcomeUnknown(new TypeError('JSON Parse error'))).toBe(true);
    expect(startOutcomeUnknown(undefined)).toBe(true);
  });

  it('keeps a definite refusal retryable', () => {
    expect(startOutcomeUnknown({ status: 400, message: 'That phone number is not valid.' })).toBe(false);
    expect(startOutcomeUnknown({ status: 403, message: 'Not available in your region.' })).toBe(false);
    expect(startOutcomeUnknown({ status: 409, message: 'You already own these.' })).toBe(false);
  });
});

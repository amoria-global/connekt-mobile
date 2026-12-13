import { recordAlbumPurchase } from './api';
import { RECORD_RETRY_PAUSES_MS, recordPurchaseUnlockCode } from './recordPurchase';

jest.mock('./api', () => ({ recordAlbumPurchase: jest.fn() }));
const record = recordAlbumPurchase as jest.Mock;
const instant = jest.fn(async () => {});

/**
 * The unlock code a buyer sees must be the one the server issued. A made-up "CNK-" code was shown, shared and printed
 * on the invoice when recording the purchase failed, and it unlocked nothing.
 */
beforeEach(() => {
  record.mockReset();
  instant.mockClear();
});

describe('recordPurchaseUnlockCode', () => {
  it('returns the server code on the first try', async () => {
    record.mockResolvedValue({ unlockCode: 'K7Q2M9' });
    expect(await recordPurchaseUnlockCode('ref-1', 'b1', instant)).toBe('K7Q2M9');
    expect(record).toHaveBeenCalledTimes(1);
    expect(instant).not.toHaveBeenCalled();
  });

  it('tries again while the purchase is not recorded yet, then returns the real code', async () => {
    record.mockRejectedValueOnce({ status: 400, message: 'Payment not settled yet' })
      .mockResolvedValueOnce({ unlockCode: undefined })
      .mockResolvedValueOnce({ unlockCode: 'ABC123' });
    expect(await recordPurchaseUnlockCode('ref-1', undefined, instant)).toBe('ABC123');
    expect(record).toHaveBeenCalledTimes(3);
    expect(instant).toHaveBeenNthCalledWith(1, RECORD_RETRY_PAUSES_MS[0]);
  });

  it('gives up with null, never an invented code, when the server never issues one', async () => {
    record.mockRejectedValue({ status: 0, message: 'The network connection was lost.' });
    const code = await recordPurchaseUnlockCode('ref-9f3a2b', 'b1', instant);
    expect(code).toBeNull();
    expect(record).toHaveBeenCalledTimes(RECORD_RETRY_PAUSES_MS.length + 1);
  });
});

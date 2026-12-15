/**
 * A coordinator's open bills came from the newest 10 payments with the settled ones dropped, so a bill older than those
 * 10 rows never showed. The server's own pending list is read instead.
 */
jest.mock('@/api/client', () => ({ api: { getOk: jest.fn() } }));
import { api } from '@/api/client';
import { getCoordinatorPendingPayments } from './api';

describe('getCoordinatorPendingPayments', () => {
  it('reads the server pending list and keeps only owed obligations', async () => {
    (api.getOk as jest.Mock).mockResolvedValue({
      action: 1,
      data: [
        { id: 'a', paymentType: 'BOOKING', amount: 100, status: 'PENDING' },
        { id: 'b', paymentType: 'STREAMING', amount: 100, status: 'PENDING' },
      ],
    });
    const rows = await getCoordinatorPendingPayments();
    expect((api.getOk as jest.Mock).mock.calls[0][0]).toBe('/coordinator/payments/pending');
    expect(rows.map((r) => r.id)).toEqual(['a']);
  });
});

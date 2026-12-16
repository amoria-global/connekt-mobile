jest.mock('@/api/client', () => ({ api: { get: jest.fn() } }));
// eslint-disable-next-line import/first
import { api } from '@/api/client';
// eslint-disable-next-line import/first
import { AREA_ROUTE, blockersFromError, getDeletionBlockers, parseBlockers } from './deletionBlockers';

const get = api.get as jest.Mock;

const wallet = { code: 'WALLET_BALANCE', area: 'wallet', count: 1, message: 'You still have money in your wallet.' };

describe('parseBlockers (ACC-04)', () => {
  it('keeps well-formed blockers', () => {
    expect(parseBlockers([wallet])).toEqual([wallet]);
  });

  it('drops entries a screen could not show: no message, unknown area, wrong shape', () => {
    expect(
      parseBlockers([{ ...wallet, message: '' }, { ...wallet, area: 'moon' }, null, 'x', { code: 1 }, wallet]),
    ).toEqual([wallet]);
  });

  it('is empty for anything that is not a list', () => {
    expect(parseBlockers(undefined)).toEqual([]);
    expect(parseBlockers({})).toEqual([]);
  });

  it('every area the server can send has a screen to open', () => {
    expect(Object.keys(AREA_ROUTE).sort()).toEqual(['bookings', 'events', 'payments', 'wallet']);
  });
});

describe('blockersFromError', () => {
  it('reads the list out of a refused deletion', () => {
    const err = { status: 409, message: 'x', body: { errorCode: 'ACCOUNT_DELETE_BLOCKED', blockers: [wallet] } };
    expect(blockersFromError(err)).toEqual([wallet]);
  });

  it('is null for any other failure, so the usual error message shows', () => {
    expect(blockersFromError({ status: 500, message: 'x', body: { errorCode: 'UNEXPECTED_ERROR' } })).toBeNull();
    expect(blockersFromError({ status: 0, message: 'offline' })).toBeNull();
    expect(blockersFromError(null)).toBeNull();
  });
});

describe('getDeletionBlockers', () => {
  beforeEach(() => get.mockReset());

  it('asks the check route and returns its list', async () => {
    get.mockResolvedValue({ action: 1, data: { canDelete: false, blockers: [wallet] } });
    expect(await getDeletionBlockers()).toEqual([wallet]);
    expect(get).toHaveBeenCalledWith('/customer/profile/deletion-check');
  });

  it('shows nothing extra when the check cannot be read, because the delete is still checked by the server', async () => {
    get.mockRejectedValue({ status: 0, message: 'offline' });
    expect(await getDeletionBlockers()).toEqual([]);
    get.mockResolvedValue({ action: 0 });
    expect(await getDeletionBlockers()).toEqual([]);
  });
});

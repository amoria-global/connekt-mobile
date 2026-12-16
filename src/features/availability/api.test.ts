import { api } from '@/api/client';
import { fetchSavedAvailability, saveWeek } from './api';
import { planFromSaved } from './weekly';

jest.mock('@/api/client', () => ({
  api: { get: jest.fn(), post: jest.fn() },
  requireOk: (r: unknown) => {
    const o = r as { action?: number; message?: string };
    if (o && o.action !== 1) throw { status: 200, message: o.message || 'failed' };
    return r;
  },
}));

const post = api.post as jest.Mock;
const get = api.get as jest.Mock;

beforeEach(() => jest.clearAllMocks());

describe('availability api (BKG-19)', () => {
  it('reads the saved week from the profile summary', async () => {
    get.mockResolvedValue({ action: 1, data: { availabilities: [{ id: 'a', dayOfWeek: 'MONDAY', startTime: '09:00:00', endTime: '17:00:00' }] } });
    expect(await fetchSavedAvailability()).toEqual([{ id: 'a', day: 'MONDAY', start: '09:00', end: '17:00' }]);
    expect(get).toHaveBeenCalledWith('/photographer/profile-summary');
  });

  it('sends add, update and delete to the routes the dashboard uses', async () => {
    post.mockResolvedValue({ action: 1 });
    const saved = [
      { id: 'a', day: 'MONDAY' as const, start: '09:00', end: '17:00' },
      { id: 'b', day: 'TUESDAY' as const, start: '09:00', end: '17:00' },
    ];
    const plan = planFromSaved(saved);
    plan.MONDAY.end = '15:00';
    plan.TUESDAY.enabled = false;
    plan.FRIDAY = { enabled: true, start: '10:00', end: '14:00' };
    expect(await saveWeek(saved, plan)).toBe(3);
    expect(post.mock.calls.map((c) => c[0])).toEqual([
      '/photographer/update-availability/a',
      '/photographer/delete-availability/b',
      '/photographer/add-availability',
    ]);
    expect(post.mock.calls[0][1]).toEqual({ dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '15:00' });
    expect(post.mock.calls[2][1]).toEqual({ dayOfWeek: 'FRIDAY', startTime: '10:00', endTime: '14:00' });
  });

  it('stops at the first refusal and surfaces the server message', async () => {
    post.mockResolvedValueOnce({ action: 0, message: 'End time cannot be before start time' });
    const plan = planFromSaved([]);
    plan.MONDAY.enabled = true;
    plan.TUESDAY.enabled = true;
    await expect(saveWeek([], plan)).rejects.toMatchObject({ message: 'End time cannot be before start time' });
    expect(post).toHaveBeenCalledTimes(1);
  });
});

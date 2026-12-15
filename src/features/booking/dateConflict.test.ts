import { dayKey, isFullyBooked } from './dateConflict';

describe('booked day pre-check', () => {
  it('writes the day the way the server does', () => {
    expect(dayKey(new Date(2027, 0, 5, 12))).toBe('2027-01-05');
  });

  it('is full when the server lists the day as a full day, or lists it without saying partial', () => {
    expect(isFullyBooked([{ date: '2027-01-05', isFullDay: true }], '2027-01-05')).toBe(true);
    expect(isFullyBooked([{ date: '2027-01-05' }], '2027-01-05')).toBe(true);
  });

  it('is not full for a partial day, another day, or nothing listed', () => {
    expect(isFullyBooked([{ date: '2027-01-05', isFullDay: false }], '2027-01-05')).toBe(false);
    expect(isFullyBooked([{ date: '2027-01-06', isFullDay: true }], '2027-01-05')).toBe(false);
    expect(isFullyBooked([], '2027-01-05')).toBe(false);
    expect(isFullyBooked(undefined, '2027-01-05')).toBe(false);
  });
});

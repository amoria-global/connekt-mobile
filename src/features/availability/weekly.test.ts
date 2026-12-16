import { DAYS, diffWeek, firstInvalidDay, formatTime, normaliseTime, parseSaved, planFromSaved } from './weekly';

const saved = [
  { id: 'a', day: 'MONDAY' as const, start: '09:00', end: '17:00' },
  { id: 'b', day: 'TUESDAY' as const, start: '09:00', end: '17:00' },
  { id: 'c', day: 'TUESDAY' as const, start: '18:00', end: '20:00' },
];

describe('weekly availability (BKG-19)', () => {
  it('reads server times of any shape and refuses bad ones', () => {
    expect(normaliseTime('09:00:00')).toBe('09:00');
    expect(normaliseTime('9:5')).toBeNull();
    expect(normaliseTime('25:00')).toBeNull();
    expect(normaliseTime(null)).toBeNull();
    expect(formatTime('00:30')).toBe('12:30 AM');
    expect(formatTime('13:00')).toBe('1:00 PM');
  });

  it('parses saved rows and skips the broken ones', () => {
    const rows = parseSaved([
      { id: 'x', dayOfWeek: 'monday', startTime: '08:00:00', endTime: '12:00:00' },
      { id: 'y', dayOfWeek: 'someday', startTime: '08:00', endTime: '12:00' },
      { id: 'z', dayOfWeek: 'FRIDAY', startTime: 'soon', endTime: '12:00' },
      { dayOfWeek: 'FRIDAY', startTime: '08:00', endTime: '12:00' },
    ]);
    expect(rows).toEqual([{ id: 'x', day: 'MONDAY', start: '08:00', end: '12:00' }]);
    expect(parseSaved(undefined)).toEqual([]);
  });

  it('sends nothing when nothing changed, except cleaning a doubled day', () => {
    const plan = planFromSaved(saved);
    expect(diffWeek(saved, plan)).toEqual([{ kind: 'delete', id: 'c' }]);
    expect(diffWeek(saved.slice(0, 2), planFromSaved(saved.slice(0, 2)))).toEqual([]);
  });

  it('adds, updates and deletes the smallest set', () => {
    const plan = planFromSaved(saved.slice(0, 2));
    plan.MONDAY = { enabled: true, start: '10:00', end: '16:00' };
    plan.TUESDAY.enabled = false;
    plan.SATURDAY = { enabled: true, start: '08:00', end: '12:00' };
    expect(diffWeek(saved.slice(0, 2), plan)).toEqual([
      { kind: 'update', id: 'a', day: 'MONDAY', start: '10:00', end: '16:00' },
      { kind: 'delete', id: 'b' },
      { kind: 'add', day: 'SATURDAY', start: '08:00', end: '12:00' },
    ]);
  });

  it('flags an enabled day that ends before it starts, ignoring disabled days', () => {
    const plan = planFromSaved([]);
    plan.SUNDAY = { enabled: false, start: '18:00', end: '08:00' };
    expect(firstInvalidDay(plan)).toBeNull();
    plan.FRIDAY = { enabled: true, start: '18:00', end: '08:00' };
    expect(firstInvalidDay(plan)).toBe('FRIDAY');
    expect(DAYS).toHaveLength(7);
  });
});

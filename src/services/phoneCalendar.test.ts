import { span } from './phoneCalendar';

const say = (d: Date) => `${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
describe('a day for the calendar of the phone', () => {
  it('goes past midnight when the end is earlier than the start', () => {
    const s = span({ title: 'x', day: '2027-01-16', start: '15:00', end: '01:30' });
    expect([say(s.startDate), say(s.endDate), s.allDay]).toEqual(['16 15:00', '17 1:30', false]);
  });
  it('lasts three hours when nobody has said when it is over', () => {
    expect(say(span({ title: 'x', day: '2027-01-16', start: '22:30:00' }).endDate)).toBe('17 1:30');
  });
  it('fills the whole day without a time', () => {
    const s = span({ title: 'x', day: '2027-01-31' });
    expect([say(s.startDate), say(s.endDate), s.allDay]).toEqual(['31 0:00', '1 0:00', true]);
  });
});

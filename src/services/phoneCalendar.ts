/**
 * Puts a day into the calendar of the phone. The phone shows its own form with everything filled in, and the person saves it there, so the
 * app never reads a calendar and needs no permission for it.
 */
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type Day = { title: string; /** YYYY-MM-DD */ day: string; /** HH:MM */ start?: string; end?: string; place?: string; words?: string };

/** From when to when. An end before the start is on the next day; without an end it lasts three hours; without a start, the whole day. */
export function span(d: Day): { startDate: Date; endDate: Date; allDay: boolean } {
  const [y, m, n] = d.day.slice(0, 10).split('-').map(Number), at = (t: string, more = 0) => { const [h, min] = t.split(':').map(Number); return new Date(y, m - 1, n + more, h || 0, min || 0); };
  if (!d.start) return { startDate: at('00:00'), endDate: at('00:00', 1), allDay: true };
  const startDate = at(d.start), endDate = d.end ? at(d.end, d.end.slice(0, 5) <= d.start.slice(0, 5) ? 1 : 0) : new Date(startDate.getTime() + 3 * 36e5);
  return { startDate, endDate, allDay: false };
}

/** False on the web preview and in an app that was built without the calendar: then the button is not shown. */
export const hasPhoneCalendar = (): boolean => Platform.OS !== 'web' && !!requireOptionalNativeModule('ExpoCalendar');

export async function putInCalendar(d: Day): Promise<void> {
  if (!hasPhoneCalendar()) return;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createEventInCalendarAsync } = require('expo-calendar/legacy') as typeof import('expo-calendar/legacy');
  await createEventInCalendarAsync({ title: d.title, ...span(d), location: d.place, notes: d.words });
}

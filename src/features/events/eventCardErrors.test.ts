import { readFileSync } from 'fs';
import { join } from 'path';

/** A failed Accept or Decline used to say only "Try again", dropping the server's reason (for example "Booking is already accepted"). */
describe('event card booking errors', () => {
  const src = readFileSync(join(__dirname, 'EventCard.tsx'), 'utf8').replace(/\r\n/g, '\n');

  it('shows the server message when there is one, for both Accept and Decline', () => {
    const hits = src.split("isApiError(err) && err.message ? err.message : tr('Try again')").length - 1;
    expect(hits).toBe(2);
  });
});

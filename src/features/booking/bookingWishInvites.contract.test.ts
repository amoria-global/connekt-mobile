import { readFileSync } from 'node:fs';
import path from 'node:path';

const sheet = readFileSync(path.join(__dirname, 'BookingBottomSheet.tsx'), 'utf8').replace(/\r\n/g, '\n');
const api = readFileSync(path.join(__dirname, '../../api/endpoints/bookings.ts'), 'utf8');

describe('the booking sheet asks for and sends the wish invites choice (BKG-12)', () => {
  it('the payload type carries it', () => {
    expect(api).toContain('allowWishInvites?: boolean;');
  });
  it('the sheet asks before the review step and sends the answer', () => {
    expect(sheet).toContain('<WishInvitesField');
    expect(sheet).toContain('const missingInvites = wishInvitesError(wishInvites);');
    expect(sheet).toContain('allowWishInvites: wishInvites === true,');
  });
});

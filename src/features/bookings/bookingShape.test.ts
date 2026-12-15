import { readFileSync } from 'fs';
import path from 'path';
import { api } from '@/api/client';
import { listBookings } from './api';

jest.mock('@/api/client', () => ({ api: { get: jest.fn(), post: jest.fn() } }));

/**
 * The payload below is what BookingResponseDTO really sends: flat fields, and the currency as currencyAbbreviation. The
 * list read currency and currencyCode, so the currency was always missing and every amount was shown in the default one,
 * and a tap opened the event screen with the BOOKING id.
 */
describe('listBookings with the real backend shape', () => {
  beforeEach(() => jest.clearAllMocks());

  it('keeps the currency the server sent, the event id and the client name', async () => {
    (api.get as jest.Mock).mockResolvedValueOnce({
      action: 1,
      data: [
        {
          id: 'b-1',
          eventId: 'e-1',
          eventTitle: 'Kigali Wedding',
          photographerId: 'p-1',
          photographerName: 'Anna K',
          status: 'PENDING',
          proposedPrice: 150000,
          currencyAbbreviation: 'RWF',
          clientName: 'Joseph M',
          createdAt: '2026-12-10T10:00:00',
        },
      ],
    });
    const [b] = await listBookings();
    expect(b).toMatchObject({
      id: 'b-1',
      eventId: 'e-1',
      eventTitle: 'Kigali Wedding',
      proposedPrice: 150000,
      currency: 'RWF',
      clientName: 'Joseph M',
    });
  });
});

describe('the bookings list screen', () => {
  const src = readFileSync(path.join(__dirname, '../../app/(app)/bookings.tsx'), 'utf8').replace(/\r\n/g, '\n');

  it('opens the event screen with the event id, not the booking id', () => {
    expect(src).toContain('router.push(`/event/${b.eventId ?? b.id}` as never)');
    expect(src).not.toContain('router.push(`/event/${b.id}` as never)');
  });
});

describe('which list a role reads', () => {
  it('a client reads the requests they sent, a photographer the ones they received', async () => {
    jest.resetModules();
    const get = jest.fn().mockResolvedValue({ data: [] });
    jest.doMock('@/api/client', () => ({ api: { get } }));
    const { listBookings } = require('./api');
    await listBookings(false);
    await listBookings(true);
    expect(get.mock.calls.map((c: unknown[]) => c[0])).toEqual(['/bookings', '/customer/bookings']);
  });
});

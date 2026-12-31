import { inItsFrancs, mapSource, mapWaiting } from './model';

describe('the money rules of 2027 in the wallet', () => {
  it('shows francs as they came in, and only where the server says so', () => {
    const tips = mapSource({ source: 'TIPS', availableBalance: 100, availableRwf: 125000 });
    expect(inItsFrancs({ code: 'RWF', rate: 1460 }, tips).rate).toBe(1250);
    expect(inItsFrancs({ code: 'USD', rate: 1 }, tips).rate).toBe(1);
    expect(inItsFrancs({ code: 'RWF', rate: 1460 }, mapSource({ source: 'TIPS', availableBalance: 100 })).rate).toBe(1460);
    expect(inItsFrancs({ code: 'RWF', rate: 1460 }, null).rate).toBe(1460);
  });
  it('lists tickets that wait, and nothing for an older server', () => {
    expect(mapWaiting(undefined)).toEqual([]);
    expect(mapWaiting([{ eventId: 'e', event: 'Jazz', amount: 90, from: '2027-01-04T02:00:00' }, { eventId: 'f', event: 'Off', amount: 5, from: null, cancelled: true }, { eventId: 'g', amount: 0 }])).toEqual([
      { id: 'e', event: 'Jazz', usd: 90, from: '2027-01-04T02:00:00', cancelled: false }, { id: 'f', event: 'Off', usd: 5, from: undefined, cancelled: true }]);
  });
});

import { donationTooLarge, receiveAfterDonation } from './model';

/** MNY-36: the server takes the donation from the payout, so the figure shown as "You receive" must be net of it. */
describe('receiveAfterDonation', () => {
  it('takes the donation off the fee-adjusted net', () => {
    expect(receiveAfterDonation(9800, 500)).toBe(9300);
  });
  it('is the net itself with no donation, a negative one or a missing one', () => {
    expect(receiveAfterDonation(9800, 0)).toBe(9800);
    expect(receiveAfterDonation(9800, -5)).toBe(9800);
    expect(receiveAfterDonation(9800, NaN)).toBe(9800);
  });
  it('never goes below zero', () => {
    expect(receiveAfterDonation(100, 500)).toBe(0);
  });
});

describe('donationTooLarge', () => {
  it('is true when the donation would take everything, false when something is left or there is none', () => {
    expect(donationTooLarge(9800, 9800)).toBe(true);
    expect(donationTooLarge(9800, 20000)).toBe(true);
    expect(donationTooLarge(9800, 9799)).toBe(false);
    expect(donationTooLarge(9800, 0)).toBe(false);
  });
});

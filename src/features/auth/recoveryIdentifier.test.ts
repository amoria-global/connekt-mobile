import { looksLikePhone, recoveryIdentifierKind } from './recoveryIdentifier';

/**
 * A phone-only account had no way to recover its password: the screen refused anything that was not an email. The server
 * already sends such an account an SMS code and accepts the number at every step, so the screen only has to let it in.
 */
describe('recoveryIdentifierKind', () => {
  it('takes an email', () => {
    for (const v of ['james@gmail.com', ' anna@mail.rs ', 'a.b+c@example.co.uk']) expect(recoveryIdentifierKind(v)).toBe('email');
  });

  it('takes a phone number however it is typed', () => {
    for (const v of ['0788123456', '+250 788 123 456', '(250) 788-123-456', '250788123456', ' 0733.456.789 ']) {
      expect(recoveryIdentifierKind(v)).toBe('phone');
    }
  });

  it('refuses what is neither', () => {
    for (const v of ['', '   ', 'james', 'james@', '12345', 'abc123456789', '0788 12 34 56 x']) {
      expect(recoveryIdentifierKind(v)).toBe('invalid');
    }
  });

  it('does not take an email for a phone', () => {
    expect(looksLikePhone('12345678@gmail.com')).toBe(false);
  });
});

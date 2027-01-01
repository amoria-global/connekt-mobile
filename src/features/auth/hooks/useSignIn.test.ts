import { isIdentifier, wireIdentifier } from './useSignIn';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/store/auth', () => ({ useAuth: () => jest.fn(), isApiError: () => false }));

describe('who is signing in', () => {
  it('takes an email or a phone number, and nothing else', () => {
    for (const ok of ['keza@example.com', ' keza@example.com ', '0788123456', '+250 788 123 456']) expect({ ok, is: isIdentifier(ok) }).toEqual({ ok, is: true });
    for (const no of ['', 'keza', 'keza@', '123']) expect({ no, is: isIdentifier(no) }).toEqual({ no, is: false });
  });
  it('sends a phone number with its country and leaves an email alone', () => {
    expect(wireIdentifier('0788123456')).toBe('250788123456');
    expect(wireIdentifier('+254 712 345 678')).toBe('254712345678');
    expect(wireIdentifier(' Keza@Example.com ')).toBe('Keza@Example.com');
  });
});

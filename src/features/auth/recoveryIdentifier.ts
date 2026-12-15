/**
 * What a person typed to recover their password: an email, a phone number, or neither. A phone-only account (made on an
 * older app or the TV app) has no email, so recovery has to accept the number it was made with; the server sends it a
 * code by SMS instead of a link, and resolves the number the same way sign-in does.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Digits with an optional +, spaces, dots, dashes or brackets, and at least seven digits. */
export function looksLikePhone(value: string): boolean {
  const v = value.trim();
  return !v.includes('@') && /^\+?[\d\s().-]+$/.test(v) && (v.match(/\d/g) ?? []).length >= 7;
}

export function recoveryIdentifierKind(value: string): 'email' | 'phone' | 'invalid' {
  const v = value.trim();
  if (EMAIL.test(v)) return 'email';
  if (looksLikePhone(v)) return 'phone';
  return 'invalid';
}

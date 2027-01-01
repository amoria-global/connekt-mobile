/**
 * Signing in with an email (or phone) and a password, and where each answer of the server leads. Shared by every sign-in page, so there is one
 * way in however it looks.
 */
import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { isNeedsPasswordChange, isNeedsTotp, isNeedsVerification } from '@/features/auth/api';
import { challengeParams } from '@/features/auth/twoFactor';
import { parsePhone } from '@/lib/phoneKit';
import { isApiError, useAuth } from '@/store/auth';

/** An email or a phone number. Phone-only accounts exist, so both are taken, though the field speaks of an email first. */
export const isIdentifier = (v: string): boolean => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim()) || /^[+\d][\d\s-]{5,}$/.test(v.trim());

/**
 * Phone-like identifiers ("0788…", "+254 712…") become full international digits ("250788123456"), so a phone matches what is stored for every
 * country, not just Rwanda. Emails pass through untouched.
 */
export function wireIdentifier(raw: string): string {
  const v = raw.trim();
  if (!/^[+0-9][0-9\s-]{5,}$/.test(v)) return v;
  const parsed = parsePhone(v, 'RW');
  return parsed.country && parsed.nsn ? `${parsed.country.dial}${parsed.nsn}` : v;
}

/** Resolves with what to tell the person, or null when they are in or on their way to the next step. */
export function useSignIn(): (email: string, password: string) => Promise<string | null> {
  const login = useAuth((s) => s.login), router = useRouter();
  return useCallback(async (email, password) => {
    try {
      await login({ email: wireIdentifier(email), password });
      return null;
    } catch (err) {
      if (isNeedsPasswordChange(err)) {
        const token = typeof err === 'object' && err !== null && 'token' in err && typeof err.token === 'string' ? err.token : '';
        router.push({ pathname: '/change-password', params: { email: typeof err.email === 'string' ? err.email : '', token } });
        return null;
      }
      if (isNeedsTotp(err)) {
        router.push({ pathname: '/verify-totp', params: challengeParams(err.challenge) });
        return null;
      }
      if (isNeedsVerification(err)) {
        router.push({ pathname: '/verify-otp', params: { customerId: err.customerId, email } });
        return null;
      }
      return isApiError(err) ? err.message : 'Something went wrong. Please try again.';
    }
  }, [login, router]);
}

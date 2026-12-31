/**
 * The pretend people. Shake the phone (or press M in the computer's window) and choose who you are; no password is needed.
 * Signing in by hand works as well: client@preview.test, organizer@, photographer@, newclient@ and so on, with any password.
 */
import { router } from 'expo-router';
import { Platform } from 'react-native';

export const PEOPLE = [['client', 'Be a client'], ['organizer', 'Be an organizer'], ['photographer', 'Be a photographer'], ['newclient', 'Be a new client'], ['neworganizer', 'Be a new organizer'], ['newphotographer', 'Be a new photographer']] as const;
export type Person = (typeof PEOPLE)[number][0];

export async function be(who: Person | null): Promise<void> {
  // Asked for here, so that this file costs nothing at launch.
  const { useAuth } = require('@/store/auth') as typeof import('@/store/auth');
  const { useOnboarding } = require('@/store/onboarding') as typeof import('@/store/onboarding');
  if (!who) { await useAuth.getState().logout(); return; }
  await useOnboarding.getState().acceptTerms();
  await useOnboarding.getState().complete();
  await useAuth.getState().login({ email: `${who}@preview.test`, password: 'preview' });
  router.replace('/');
}

export function addPeople(): void {
  if (Platform.OS === 'web') { (globalThis as { be?: typeof be }).be = be; return; }
  try {
    const { registerDevMenuItems } = require('expo-dev-menu') as { registerDevMenuItems: (items: { name: string; callback: () => void; shouldCollapse?: boolean }[]) => Promise<void> };
    void registerDevMenuItems([...PEOPLE.map(([who, name]) => ({ name, shouldCollapse: true, callback: () => void be(who) })), { name: 'Sign out', shouldCollapse: true, callback: () => void be(null) }]).catch(() => undefined);
  } catch { /* Expo Go has no such menu: sign in by hand. */ }
}

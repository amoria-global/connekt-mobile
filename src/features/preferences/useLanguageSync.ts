import { useEffect, useRef } from 'react';
import { useRole } from '@/features/auth/role';
import { useAuth } from '@/store/auth';
import { useLanguage } from '@/store/language';
import { getPreferences, preferencesBase, setTextPreference } from './api';
import { reconcileLanguage, serverLanguage } from './languageSync';

/**
 * Shares the language between the web and the app (audit ACC-15). On sign-in the saved language is read once and applied;
 * after that a change made in the app is saved. A failed read or save is ignored: the language still works on the device.
 */
export function useLanguageSync(): void {
  const { isPhotographer, isCoordinator } = useRole();
  const userId = useAuth((s) => s.user?.customerId);
  const language = useLanguage((s) => s.language);
  const hydrated = useLanguage((s) => s.isHydrated);
  const base = preferencesBase({ isPhotographer, isCoordinator });
  const lastKnown = useRef<string | undefined>(undefined);
  const readFor = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!userId || !hydrated || readFor.current === userId) return;
    readFor.current = userId;
    let cancelled = false;
    void (async () => {
      try {
        const prefs = await getPreferences(base);
        if (cancelled) return;
        const plan = reconcileLanguage(useLanguage.getState().language, serverLanguage(prefs));
        if (plan.apply) {
          lastKnown.current = plan.apply;
          await useLanguage.getState().setLanguage(plan.apply);
        } else if (plan.push) {
          lastKnown.current = plan.push;
          await setTextPreference(base, 'language', plan.push);
        } else {
          lastKnown.current = useLanguage.getState().language;
        }
      } catch {
        readFor.current = undefined; // try again next time the screen mounts
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, hydrated, base]);

  useEffect(() => {
    if (!userId || lastKnown.current === undefined || lastKnown.current === language) return;
    lastKnown.current = language;
    void setTextPreference(base, 'language', language).catch(() => {});
  }, [userId, language, base]);
}
